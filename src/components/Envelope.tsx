/* The three contact cards are letters; the envelope closes the metaphor.
   Pure CSS origami: four flaps, open at rest, folded in on hover/focus-within
   of the parent card (the `group` class). Perspective lives on the container,
   each flap rotates on its own fold edge. No JS, no WebGL, no GSAP. */
export function Envelope() {
  return (
    <div aria-hidden className="env">
      <div className="env__body" />
      <div className="env__flap env__flap--top" />
      <div className="env__flap env__flap--right" />
      <div className="env__flap env__flap--left" />
      <div className="env__flap env__flap--bottom" />
      <div className="env__seal" />
    </div>
  );
}
