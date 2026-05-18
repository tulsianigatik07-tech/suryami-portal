import { cn } from "@/lib/utils"

const SIZE_MAP = {
  sm: { box: 32, radius: 8, font: "text-[15px]" },
  md: { box: 40, radius: 9, font: "text-[17px]" },
  lg: { box: 52, radius: 11, font: "text-[20px]" },
}

const LOGO_SRC = "/suryami-logo.jpeg"

export default function Logo({
  size = "md",
  showText = true,
  showTagline = false,
  variant = "default",
  className,
}) {
  const cfg = SIZE_MAP[size] || SIZE_MAP.md
  const wordmarkColor = variant === "white" ? "text-white" : "text-slate-900"
  const taglineColor = variant === "white" ? "text-cyan-300/80" : "text-gray-500"

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className="shadow-sm ring-1 ring-blue-400/30"
        style={{
          width: cfg.box,
          height: cfg.box,
          borderRadius: cfg.radius,
          backgroundColor: "#050c1f",
          backgroundImage: `url(${LOGO_SRC})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: "320% auto",
          backgroundPosition: "50% 30%",
        }}
        aria-label="Suryami logo"
        role="img"
      />
      {showText && (
        <div className="flex flex-col leading-tight">
          <span
            className={cn(
              "font-semibold tracking-wide",
              cfg.font,
              wordmarkColor
            )}
            style={{ letterSpacing: "0.04em" }}
          >
            SURYAMI
          </span>
          {showTagline && (
            <span
              className={cn(
                "text-[10px] uppercase tracking-[0.18em]",
                taglineColor
              )}
            >
              Premium B2B Airport Transfers
            </span>
          )}
        </div>
      )}
    </div>
  )
}
