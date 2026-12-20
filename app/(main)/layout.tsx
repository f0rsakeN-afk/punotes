import Footer from "@/components/shared/Footer";
import MainLayoutClient from "./mainLayoutClient";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MainLayoutClient footer={<Footer />}>{children}</MainLayoutClient>;
}
