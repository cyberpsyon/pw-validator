// Kinetic headline: words rise out of a mask while the variable font
// stretches into its expanded resting width (base.css .kinetic). Real spaces
// sit between word spans so innerText and screen readers read normal text.
export default function Kinetic({ as: Tag = "h1", text, className = "", children, offset = 0, highlight = "" }) {
  const words = String(text).split(" ");
  return (
    <Tag className={`kinetic ${className}`}>
      {words.map((w, i) => (
        <span key={i}>
          <span className={`kw${highlight && w.replace(/[^\w]/g, "") === highlight ? " hl" : ""}`}>
            <span style={{ "--w": i + offset }}>{w}</span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
      {children}
    </Tag>
  );
}
