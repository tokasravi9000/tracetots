export default function MakeLayout({ children }: LayoutProps<"/make">) {
  return <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">{children}</div>;
}
