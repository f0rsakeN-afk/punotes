import type { PublicUserProfile } from "@/lib/userProfile";

export interface getPYQS {
  id: string;
  semester: string;
  year: string;
  branch: string;
  fileSize: string;
  url: string;
  createdAt: string;
  contributor: PublicUserProfile | null;
}
