export const SHAPES = ["▲", "◆", "●", "■"];

export function AnswerGrid({
  answers,
  correctIndex = null,
  counts = null,
  selectedIndex = null,
  onPick,
  disabled,
}: {
  answers: string[];
  correctIndex?: number | null;
  counts?: number[] | null;
  selectedIndex?: number | null;
  onPick?: (index: number) => void;
  disabled?: boolean;
}) {
  const revealed = correctIndex != null;
  return (
    <div className="answers">
      {answers.map((text, i) => {
        const cls = [
          "answer",
          `a${i % 4}`,
          revealed && i === correctIndex ? "correct" : "",
          revealed && i !== correctIndex ? "dim" : "",
          selectedIndex === i ? "selected" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const content = (
          <>
            <span className="shape" aria-hidden>
              {SHAPES[i % 4]}
            </span>
            <span>{text}</span>
            {counts && <span className="count">{counts[i] ?? 0}</span>}
          </>
        );
        return onPick ? (
          <button key={i} className={cls} onClick={() => onPick(i)} disabled={disabled}>
            {content}
          </button>
        ) : (
          <div key={i} className={cls}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
