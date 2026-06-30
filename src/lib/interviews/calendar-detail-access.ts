import { isManagerLike } from "@/lib/auth/scope";
import type { PipelineScheduledInterview } from "@/types/application-pipeline";
import { UserRole } from "@/types";

export interface InterviewDetailFieldAccess {
  showBidder: boolean;
  showRecruiter: boolean;
  showResume: boolean;
  showMeetingLink: boolean;
  showJobPosting: boolean;
  showApplicationLink: boolean;
  showCallerAssign: boolean;
}

export function getInterviewDetailFieldAccess(
  role: UserRole | undefined,
  viewerId: string | undefined,
  interview: Pick<PipelineScheduledInterview, "bidderId" | "callerId">,
): InterviewDetailFieldAccess {
  if (!role) {
    return {
      showBidder: false,
      showRecruiter: false,
      showResume: false,
      showMeetingLink: false,
      showJobPosting: false,
      showApplicationLink: false,
      showCallerAssign: false,
    };
  }

  if (isManagerLike(role)) {
    return {
      showBidder: true,
      showRecruiter: true,
      showResume: true,
      showMeetingLink: true,
      showJobPosting: true,
      showApplicationLink: true,
      showCallerAssign: true,
    };
  }

  if (role === UserRole.CALLER) {
    return {
      showBidder: false,
      showRecruiter: true,
      showResume: false,
      showMeetingLink: true,
      showJobPosting: true,
      showApplicationLink: false,
      showCallerAssign: false,
    };
  }

  if (role === UserRole.BIDDER) {
    const isOwnApplication = Boolean(viewerId && viewerId === interview.bidderId);
    return {
      showBidder: false,
      showRecruiter: false,
      showResume: false,
      showMeetingLink: false,
      showJobPosting: isOwnApplication,
      showApplicationLink: isOwnApplication,
      showCallerAssign: false,
    };
  }

  return {
    showBidder: false,
    showRecruiter: false,
    showResume: false,
    showMeetingLink: false,
    showJobPosting: false,
    showApplicationLink: false,
    showCallerAssign: false,
  };
}
