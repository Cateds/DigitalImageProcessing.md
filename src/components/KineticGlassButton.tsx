import {
  Children,
  cloneElement,
  useMemo,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { GlassLayer, GlassSwap, type GlassOptics } from "@/components/liquid-glass";

export type KineticGlassButtonSize = "sm" | "md" | "lg";

export interface KineticGlassButtonProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  children?: ReactNode;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  size?: KineticGlassButtonSize;
  asChild?: boolean;
}

const SIZES: Record<KineticGlassButtonSize, string> = {
  sm: "h-9 gap-1.5 px-3.5 text-[13px] [&_svg]:size-3.5",
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-11 gap-2 px-6 text-[14.5px] [&_svg]:size-4",
};

/**
 * Restrained MD3 Neutral optical profile for tinted Liquid Glass buttons:
 * - Always mounted (zero hover mount/unmount flash).
 * - Dialed-back bevel, rim, and shadow so resting buttons visually match
 *   the flat MD3 Neutral nav track beside them, while preserving full
 *   WebGL2 hover swell, spring press, and rubber-band pull physics.
 */
const NEUTRAL_BUTTON_OPTICS: GlassOptics = {
  light: 0.12,
  rim: 0.2,
  bevel: 0.22,
  fresnel: 0.12,
  inner: 0.05,
  reflection: 0.16,
  caustic: 0.1,
  shadow: 0.08,
  shadowSoftness: 0.7,
  shadowOffset: 0.4,
  cursorLight: true,
};

export default function KineticGlassButton({
  children,
  icon,
  iconPosition = "end",
  size = "md",
  asChild = false,
  className = "",
  type = "button",
  ...rest
}: KineticGlassButtonProps) {
  const optics = useMemo(() => NEUTRAL_BUTTON_OPTICS, []);
  const own = asChild
    ? `${(Children.only(children) as ReactElement<{ className?: string }>).props.className ?? ""} ${className}`
    : className;
  const corners = /(^|\s)!?rounded-/.test(own) ? "" : "rounded-full";
  const classes = `relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-medium whitespace-nowrap select-none outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:shrink-0 ${SIZES[size]}`;

  const content = (label: ReactNode) => (
    <>
      <GlassLayer material="tinted" pull={true} swell={true} optics={optics} />
      {icon && iconPosition === "start" && <GlassSwap>{icon}</GlassSwap>}
      {label !== undefined && label !== null && label !== "" && <GlassSwap>{label}</GlassSwap>}
      {icon && iconPosition === "end" && <GlassSwap>{icon}</GlassSwap>}
    </>
  );

  if (asChild) {
    const child = Children.only(children) as ReactElement<{
      className?: string;
      children?: ReactNode;
    }>;
    return cloneElement(
      child,
      {
        ...rest,
        "data-glass-host": "",
        draggable: false,
        className: `${classes} ${child.props.className ?? ""} ${className}`,
      } as Record<string, unknown>,
      content(child.props.children),
    );
  }

  return (
    <button
      data-glass-host=""
      type={type}
      className={`${classes} ${className}`}
      {...rest}
    >
      {content(children)}
    </button>
  );
}
