type Props = {
  ref: React.Ref<HTMLDivElement>;
  id: string;
  labelledBy: string;
  roomForBar: boolean; // space at the end, so the order bar never covers a dish
  children: React.ReactNode;
};

// The scrolling area, linked to the selected tab for screen readers.
export function TabPanel({ ref, id, labelledBy, roomForBar, children }: Props) {
  return (
    <div
      ref={ref}
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      className={`no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain ${roomForBar ? "pb-24" : "pb-6"}`}
    >
      {children}
    </div>
  );
}
