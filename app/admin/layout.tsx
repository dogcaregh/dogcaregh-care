export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ backgroundColor: "#071c1e", minHeight: "100vh" }}>
      {children}
    </div>
  );
}
