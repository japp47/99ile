import { Toaster as Sonner, type ToasterProps } from "sonner";
import { usePref } from "@/lib/prefs";

/** Short notices such as "Added to your Error log". Follows the theme chosen in Settings. */
const Toaster = (props: ToasterProps) => {
  const [theme] = usePref<"auto" | "light" | "dark">("theme", "auto");
  return (
    <Sonner
      theme={theme === "auto" ? "system" : theme}
      position="bottom-center"
      className="toaster group"
      // Above the phone's tab bar. The library's own text (13px, 12px on the button) and its 24px button are too small.
      mobileOffset={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}
      toastOptions={{
        classNames: {
          toast: "text-base! py-3!",
          description: "text-sm!",
          actionButton: "h-11! px-4! rounded-md! text-base! lg:h-9!",
        },
      }}
      style={
        {
          "--normal-bg": "var(--foreground)",
          "--normal-text": "var(--background)",
          "--normal-border": "transparent",
          "--border-radius": "10px",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
