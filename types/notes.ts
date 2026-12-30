import type { PublicUserProfile } from "@/lib/userProfile";

export interface notesResponse {
  id: string;
  semester: string;
  branch: string;
  fileSize: string;
  url: string;
  name: string;
  subject: string;
  createdAt: string;
  contributor: PublicUserProfile | null;
}
