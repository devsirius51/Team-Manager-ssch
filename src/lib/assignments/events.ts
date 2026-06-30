export const INTERVIEW_CALLER_ASSIGNED_EVENT = "agency:interview-caller-assigned";

export interface InterviewCallerAssignedDetail {
  interviewId: string;
  callerId: string;
  callerName: string;
}

export function notifyInterviewCallerAssigned(
  interviewId: string,
  callerId: string,
  callerName: string,
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<InterviewCallerAssignedDetail>(INTERVIEW_CALLER_ASSIGNED_EVENT, {
      detail: { interviewId, callerId, callerName },
    }),
  );
}
