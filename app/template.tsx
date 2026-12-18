// Route transitions are handled once by .page-enter inside the main layout,
// so this template stays a plain passthrough to avoid double animation.
export default function Template({ children }: { children: React.ReactNode }) {
  return children;
}
