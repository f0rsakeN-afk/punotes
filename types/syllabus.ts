import type { PublicUserProfile } from "@/lib/userProfile";

export interface syllabusData {
  id: string;
  branch: string;
  fileSize: string;
  url: string;
  semester: string;
  createdAt: string;
  contributor: PublicUserProfile | null;
}
