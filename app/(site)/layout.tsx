import SiteHeader from "./_components/SiteHeader";
import CookieConsentBanner from "./_components/CookieConsentBanner";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ background: "#fff", color: "#0b0b0b", minHeight: "100vh" }}>
      <SiteHeader />
      {children}
      <CookieConsentBanner />
    </div>
  );
}