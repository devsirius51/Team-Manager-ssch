import JSZip from "jszip";

const NIL_TBL_BORDERS = `<w:tblBorders>
          <w:top w:val="nil"/>
          <w:left w:val="nil"/>
          <w:bottom w:val="nil"/>
          <w:right w:val="nil"/>
          <w:insideH w:val="nil"/>
          <w:insideV w:val="nil"/>
        </w:tblBorders>`;

const ZERO_CELL_MAR = `<w:tblCellMar>
          <w:top w:type="dxa" w:w="0"/>
          <w:bottom w:type="dxa" w:w="0"/>
          <w:left w:type="dxa" w:w="0"/>
          <w:right w:type="dxa" w:w="0"/>
        </w:tblCellMar>`;

/** html-to-docx draws visible borders on every table — remove for resume role headers. */
export function fixResumeTableLayout(xml: string): string {
  let result = xml;

  result = result.replace(/<w:tblBorders>[\s\S]*?<\/w:tblBorders>/g, NIL_TBL_BORDERS);
  result = result.replace(/<w:tcBorders>[\s\S]*?<\/w:tcBorders>/g, "");
  result = result.replace(
    /<w:tblCellMar>[\s\S]*?<\/w:tblCellMar>/g,
    ZERO_CELL_MAR,
  );
  result = result.replace(/<w:jc w:val="center"\/>/g, '<w:jc w:val="left"/>');

  result = result.replace(/<w:tr>([\s\S]*?)<\/w:tr>/g, (rowXml) => {
    let cellIndex = 0;
    return rowXml.replace(/<w:tc>([\s\S]*?)<\/w:tc>/g, (cellXml, cellInner) => {
      cellIndex += 1;
      if (cellIndex !== 2) return cellXml;

      let inner = cellInner;
      if (/<w:pPr>/.test(inner)) {
        inner = inner.replace(
          /<w:pPr>([\s\S]*?)<\/w:pPr>/g,
          (_m: string, pPr: string) => {
            if (pPr.includes('w:val="right"')) return `<w:pPr>${pPr}</w:pPr>`;
            return `<w:pPr>${pPr}<w:jc w:val="right"/></w:pPr>`;
          },
        );
      } else {
        inner = inner.replace(
          /<w:p>/g,
          "<w:p><w:pPr><w:jc w:val=\"right\"/></w:pPr>",
        );
      }
      return `<w:tc>${inner}</w:tc>`;
    });
  });

  return result;
}

/** Strip invalid control chars from OOXML text nodes. */
function stripInvalidXmlCharacters(xml: string) {
  return xml.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,
    "",
  );
}

/** html-to-docx can emit w:header="undefined" when margins are partial — Word rejects that. */
function fixPgMarAttributes(xml: string) {
  return xml.replace(/<w:pgMar([^>]*)\/>/g, (match, attrs: string) => {
    const cleaned = attrs.replace(/\s+w:[a-zA-Z]+="undefined"/g, "");
    return `<w:pgMar${cleaned}/>`;
  });
}

/** Escape bare ampersands inside w:t nodes. */
function fixBareAmpersandsInTextNodes(xml: string) {
  return xml.replace(/<w:t([^>]*)>([\s\S]*?)<\/w:t>/g, (match, attrs, text) => {
    if (!/&(?!(amp|lt|gt|quot|apos);)/.test(text)) return match;
    const fixed = text.replace(/&(?!(amp|lt|gt|quot|apos);)/g, "&amp;");
    return `<w:t${attrs}>${fixed}</w:t>`;
  });
}

function sanitizeDocumentXml(xml: string) {
  let result = stripInvalidXmlCharacters(xml);
  result = fixPgMarAttributes(result);
  result = fixBareAmpersandsInTextNodes(result);
  result = fixResumeTableLayout(result);
  return result;
}

/**
 * html-to-docx emits <w:sectPr> before body content and may write invalid
 * w:pgMar values (e.g. header="undefined"). Word requires sectPr last and
 * valid margin attributes.
 */
export async function fixDocxStructure(buffer: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buffer);
  const documentFile = zip.file("word/document.xml");
  if (!documentFile) return buffer;

  let xml = await documentFile.async("string");
  const sectMatches = [...xml.matchAll(/<w:sectPr[\s\S]*?<\/w:sectPr>/g)];
  if (sectMatches.length === 0) {
    xml = sanitizeDocumentXml(xml);
    zip.file("word/document.xml", xml);
    return Buffer.from(
      await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
    );
  }

  const sectPr = fixPgMarAttributes(sectMatches[0][0]);
  for (const match of sectMatches) {
    xml = xml.replace(match[0], "");
  }
  xml = xml.replace("</w:body>", `${sectPr}</w:body>`);
  xml = sanitizeDocumentXml(xml);
  zip.file("word/document.xml", xml);

  return Buffer.from(
    await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
  );
}
