// The floating Play button only appears once both in-page Play buttons are out of view.
const float = document.getElementById("float-play");
const anchors = ["cta-hero", "cta-bottom"]
  .map((id) => document.getElementById(id))
  .filter((el): el is HTMLElement => el !== null);

if (float && anchors.length > 0 && "IntersectionObserver" in window) {
  const visible = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    float.hidden = visible.size > 0;
  });
  for (const el of anchors) observer.observe(el);
}
