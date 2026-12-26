export function output(name: string, format: string, text: string) {
  if (format === "Print / PDF") {
    const frame = document.createElement("iframe");
    frame.title = "Print " + name + " report";
    frame.style.cssText = "position:fixed;width:1px;height:1px;bottom:0;border:0";
    document.body.append(frame);
    const doc = frame.contentDocument!,
      pre = doc.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;font:10pt monospace";
    pre.textContent = text;
    doc.body.append(pre);
    frame.contentWindow!.onafterprint = () => frame.remove();
    requestAnimationFrame(() => frame.contentWindow?.print());
    return;
  }
  const url = URL.createObjectURL(
      new Blob([text], {
        type: format === "JSON" ? "application/json" : "text/markdown;charset=utf-8",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "techgiteasy-" + name + "." + (format === "JSON" ? "json" : "md");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
