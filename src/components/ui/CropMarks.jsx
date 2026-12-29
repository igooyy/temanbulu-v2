export function CropMarks({ corners = 'all' }) {
  const showTL = corners === 'all' || corners === 'top';
  const showTR = corners === 'all' || corners === 'top';
  const showBL = corners === 'all' || corners === 'bottom';
  const showBR = corners === 'all' || corners === 'bottom';

  return (
    <>
      {showTL && <span className="crop-mark crop-mark-tl" aria-hidden="true" />}
      {showTR && <span className="crop-mark crop-mark-tr" aria-hidden="true" />}
      {showBL && <span className="crop-mark crop-mark-bl" aria-hidden="true" />}
      {showBR && <span className="crop-mark crop-mark-br" aria-hidden="true" />}
    </>
  );
}
