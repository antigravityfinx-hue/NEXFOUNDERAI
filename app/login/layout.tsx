// Login has its own layout — no site header/footer
export default function LoginLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
