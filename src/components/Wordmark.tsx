type WordmarkProps = {
  collapsed?: boolean;
  iconOnly?: boolean;
};

export function Wordmark({ collapsed = false, iconOnly = false }: WordmarkProps) {
  const size = collapsed ? 28 : 32;

  return (
    <span
      role="img"
      aria-label="Àtúnṣe Desktop"
      style={{ display: "inline-flex", alignItems: "center", gap: 10, userSelect: "none" }}
    >
      <span
        style={{
          width: size,
          height: size,
          flexShrink: 0,
          overflow: "hidden",
          borderRadius: 6,
          border: "1px solid rgba(255,255,255,0.12)",
          background: "#141311",
        }}
      >
        <img
          alt=""
          src="/logos/icon.svg"
          width={size}
          height={size}
          style={{ display: "block", objectFit: "cover", transform: "scale(1.45)" }}
        />
      </span>

      {!collapsed && !iconOnly && (
        <span
          aria-hidden="true"
          style={{
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--atunse-text, #f4f4f5)",
          }}
        >
          Àtún
          <span style={{ position: "relative", display: "inline-block" }}>
            s
            <span
              style={{
                position: "absolute",
                bottom: -2,
                left: "50%",
                width: 4,
                height: 4,
                borderRadius: "50%",
                transform: "translateX(-50%)",
                background: "var(--atunse-accent, #2dd4bf)",
              }}
            />
          </span>
          e Desktop
        </span>
      )}
    </span>
  );
}