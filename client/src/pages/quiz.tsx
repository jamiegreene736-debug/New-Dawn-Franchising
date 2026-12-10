import { useState } from "react";
import { ArrowRight, ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { quizCopy, type QuizQuestionId, type QuizTier } from "@/i18n/pages/quiz";
import quizMeta from "@/i18n/pages/quiz/meta";

// Scoring lives here, on stable ids; the question and answer text comes from copy
// (`t.questions[id]`), matched to these points by index.
type Question = {
  id: QuizQuestionId;
  points: number[];
};

const QUESTIONS: Question[] = [
  { id: "investment", points: [1, 3, 4, 4] },
  { id: "timeline", points: [4, 4, 3, 1] },
  { id: "visa", points: [4, 3, 3, 2] },
  { id: "involvement", points: [4, 4, 2, 1] },
  { id: "experience", points: [4, 3, 3, 4] },
  { id: "location", points: [4, 4, 2, 0] },
  { id: "goal", points: [4, 4, 3, 2] },
];

function getResultTier(score: number): QuizTier {
  const max = QUESTIONS.length * 4;
  const pct = score / max;

  if (pct >= 0.78) return "strong";
  if (pct >= 0.55) return "good";
  return "early";
}

export default function QuizPage() {
  const t = useCopy(quizCopy);
  usePageMeta(quizMeta);
  const [step, setStep] = useState(0);
  const [selectedIndices, setSelectedIndices] = useState<(number | null)[]>(
    () => new Array(QUESTIONS.length).fill(null)
  );
  const [showResult, setShowResult] = useState(false);

  const current = QUESTIONS[step];
  const currentCopy = t.questions[current.id];
  const progress = showResult ? 100 : ((step + 1) / QUESTIONS.length) * 100;
  const canGoNext = selectedIndices[step] !== null;
  const isLast = step === QUESTIONS.length - 1;

  function selectAnswer(answerIndex: number) {
    setSelectedIndices((prev) => {
      const next = [...prev];
      next[step] = answerIndex;
      return next;
    });
  }

  function goNext() {
    if (isLast) {
      setShowResult(true);
    } else {
      setStep((s) => s + 1);
    }
  }

  function goBack() {
    if (showResult) {
      setShowResult(false);
    } else if (step > 0) {
      setStep((s) => s - 1);
    }
  }

  function restart() {
    setStep(0);
    setSelectedIndices(new Array(QUESTIONS.length).fill(null));
    setShowResult(false);
  }

  const totalScore = selectedIndices.reduce<number>(
    (sum, idx, qIdx) => sum + (idx !== null ? QUESTIONS[qIdx].points[idx] : 0),
    0
  );
  const tier = getResultTier(totalScore);
  const result = { tier, ...t.tiers[tier] };

  // Monochrome tier marker: the one warm accent is reserved for the strongest tier.
  const tierDot = {
    strong: "bg-[color:var(--nd-highlight)]",
    good: "bg-[color:var(--nd-ink)]",
    early: "border border-[color:var(--nd-ink-50)]",
  };

  return (
    <div data-testid="page-quiz" className="min-h-screen">
      <section className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[640px]">
            <span className="nd-eyebrow">{t.eyebrow}</span>
            <h1 data-testid="quiz-title" className="nd-display text-[clamp(36px,4.8vw,56px)]">
              {t.title}{" "}
              <span className="nd-soft">{t.titleSoft}</span>
            </h1>
            <p className="nd-lead">
              {t.lead(QUESTIONS.length)}
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-[640px] md:mt-16">
            <div className="mb-3 flex items-center justify-between text-[13px] text-[color:var(--nd-ink-70)]">
              <span>
                {showResult
                  ? t.results
                  : t.questionOf(step + 1, QUESTIONS.length)}
              </span>
              <span className="tabular-nums text-[color:var(--nd-ink-50)]">{Math.round(progress)}%</span>
            </div>
            <Progress
              data-testid="quiz-progress"
              value={progress}
              aria-label={t.progressLabel}
              className="h-[3px] bg-[color:var(--nd-line)]"
            />
          </div>

          <div className="mx-auto mt-10 max-w-[640px]">
            {showResult ? (
              <Card data-testid="quiz-result" className="border-0 p-6 shadow-none md:p-10">
                <div className="flex flex-col items-center gap-4 text-center">
                  <div data-testid="quiz-result-badge" className="nd-chip bg-white px-3 py-1 text-[13px]">
                    <span aria-hidden="true" className={`size-1.5 rounded-full ${tierDot[result.tier]}`} />
                    {result.title}
                  </div>

                  <div
                    data-testid="quiz-result-score"
                    className="nd-stat-value text-[clamp(56px,9vw,84px)] tabular-nums"
                  >
                    {totalScore}/{QUESTIONS.length * 4}
                  </div>

                  <p className="nd-body max-w-lg text-[16px]">{result.subtitle}</p>
                </div>

                <ul className="nd-panel nd-check-list mt-8 p-5 md:p-6">
                  {result.details.map((d, i) => (
                    <li key={i} data-testid={`quiz-detail-${i}`}>
                      {d}
                    </li>
                  ))}
                </ul>

                <div className="nd-actions mt-8 justify-center">
                  <Button
                    data-testid="quiz-restart"
                    variant="ghost"
                    className="min-h-[42px] gap-2 px-4 text-[15px] text-[color:var(--nd-ink-70)]"
                    onClick={restart}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    {t.retake}
                  </Button>
                  <Link href="/contact" data-testid="quiz-cta" className="nd-btn nd-btn-primary">
                    {t.cta}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ) : (
              <div data-testid={`quiz-question-${current.id}`}>
                <h2 className="nd-subtitle text-[clamp(23px,2.6vw,28px)]">{currentCopy.question}</h2>
                {currentCopy.subtitle && <p className="nd-body mt-2">{currentCopy.subtitle}</p>}

                <div className="mt-7 grid gap-2" role="group" aria-label={currentCopy.question}>
                  {current.points.map((_, i) => {
                    const isSelected = selectedIndices[step] === i;
                    return (
                      <button
                        key={i}
                        data-testid={`quiz-answer-${current.id}-${i}`}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectAnswer(i)}
                        className={
                          "flex w-full items-center gap-3.5 rounded-2xl border px-5 py-4 text-left text-[15px] leading-[1.45] transition-colors " +
                          (isSelected
                            ? "border-[color:var(--nd-ink)] bg-[color:var(--nd-tile)] font-medium text-[color:var(--nd-ink)]"
                            : "border-[color:var(--nd-line)] bg-white text-[color:var(--nd-ink-70)] hover:border-[color:var(--nd-ink-50)] hover:text-[color:var(--nd-ink)]")
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={
                            "grid size-[18px] shrink-0 place-items-center rounded-full border transition-colors " +
                            (isSelected
                              ? "border-[color:var(--nd-ink)] bg-[color:var(--nd-ink)]"
                              : "border-[color:var(--nd-ink-50)]")
                          }
                        >
                          {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                        </span>
                        {currentCopy.answers[i]}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <Button
                    data-testid="quiz-back"
                    variant="ghost"
                    className="min-h-[42px] gap-2 px-3 text-[15px] text-[color:var(--nd-ink-70)]"
                    onClick={goBack}
                    disabled={step === 0}
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    {t.back}
                  </Button>
                  <Button
                    data-testid="quiz-next"
                    className="min-h-[42px] gap-2 px-5 text-[15px]"
                    onClick={goNext}
                    disabled={!canGoNext}
                  >
                    {isLast ? t.seeResults : t.next}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            <p className="nd-fine mt-10 text-center">
              {t.disclaimer}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
