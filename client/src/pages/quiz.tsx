import { useState } from "react";
import { ArrowRight, ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";

type Answer = {
  label: string;
  points: number;
};

type Question = {
  id: string;
  question: string;
  subtitle?: string;
  answers: Answer[];
};

const QUESTIONS: Question[] = [
  {
    id: "investment",
    question: "How much capital are you prepared to invest in a U.S. business?",
    subtitle: "This helps us understand which franchise tier fits your situation.",
    answers: [
      { label: "Under $100,000", points: 1 },
      { label: "$100,000 – $200,000", points: 3 },
      { label: "$200,000 – $400,000", points: 4 },
      { label: "Over $400,000", points: 4 },
    ],
  },
  {
    id: "timeline",
    question: "When are you looking to start your U.S. business?",
    answers: [
      { label: "Within the next 3 months", points: 4 },
      { label: "3 to 6 months", points: 4 },
      { label: "6 to 12 months", points: 3 },
      { label: "More than 12 months out", points: 1 },
    ],
  },
  {
    id: "visa",
    question: "What is your current U.S. immigration status?",
    subtitle: "Select the option that best describes your situation.",
    answers: [
      { label: "I need an E-2 visa to enter/stay in the U.S.", points: 4 },
      { label: "I have a different visa and want to switch to E-2", points: 3 },
      { label: "I'm a U.S. citizen or permanent resident", points: 3 },
      { label: "I'm not sure yet", points: 2 },
    ],
  },
  {
    id: "involvement",
    question: "How involved do you want to be in day-to-day operations?",
    answers: [
      { label: "Director-led — I want an expert team to handle execution", points: 4 },
      { label: "Oversight only — I'll review reports and make key decisions", points: 4 },
      { label: "Somewhat involved — I'd help with some tasks", points: 2 },
      { label: "Fully hands-on — I want to do everything myself", points: 1 },
    ],
  },
  {
    id: "experience",
    question: "Do you have experience in property management or real estate?",
    answers: [
      { label: "Yes, significant experience", points: 4 },
      { label: "Some experience or related industry", points: 3 },
      { label: "No, but I'm eager to learn", points: 3 },
      { label: "No, and I prefer not to learn — I want it handled for me", points: 4 },
    ],
  },
  {
    id: "location",
    question: "Are you open to a franchise territory in Texas?",
    answers: [
      { label: "Yes, Texas is my top choice", points: 4 },
      { label: "Yes, I'm open to Texas", points: 4 },
      { label: "I'd consider it, but prefer other states", points: 2 },
      { label: "No, I'm only interested in other states", points: 0 },
    ],
  },
  {
    id: "goal",
    question: "What's your primary goal with this investment?",
    answers: [
      { label: "Build a business that qualifies for an E-2 visa", points: 4 },
      { label: "Generate steady income through property management", points: 4 },
      { label: "Diversify my investments into the U.S. market", points: 3 },
      { label: "I'm still exploring options", points: 2 },
    ],
  },
];

type Result = {
  tier: "strong" | "good" | "early";
  title: string;
  subtitle: string;
  details: string[];
};

function getResult(score: number): Result {
  const max = QUESTIONS.length * 4;
  const pct = score / max;

  if (pct >= 0.78) {
    return {
      tier: "strong",
      title: "Strong fit",
      subtitle:
        "Based on your answers, you appear to be a strong candidate for the New Dawn franchise model.",
      details: [
        "Your investment range and timeline align well with our franchise requirements.",
        "Your preference for director-led operations with professional execution matches our territory representative model.",
        "Texas is a great market for long-term rental management — and you're open to it.",
        "We recommend requesting the overview deck and scheduling an intro call.",
      ],
    };
  }

  if (pct >= 0.55) {
    return {
      tier: "good",
      title: "Potential fit",
      subtitle:
        "You share several qualities with our ideal franchise investors. A few areas may need further discussion.",
      details: [
        "Some of your preferences or circumstances may need alignment with our model.",
        "A conversation with our team can help clarify whether this is the right path.",
        "We're happy to walk you through the operating model and answer questions.",
        "Request the overview deck to learn more about how the franchise works.",
      ],
    };
  }

  return {
    tier: "early",
    title: "Early stage",
    subtitle:
      "It looks like you may be in the early stages of exploring franchise options. That's completely fine.",
    details: [
      "Our franchise requires a meaningful capital commitment and openness to the Texas market.",
      "The model is designed for investors who want to direct a professionally operated business.",
      "If your circumstances change, we'd love to hear from you.",
      "In the meantime, explore our Why E-2 page to learn more about the visa and model.",
    ],
  };
}

export default function QuizPage() {
  const [step, setStep] = useState(0);
  const [selectedIndices, setSelectedIndices] = useState<(number | null)[]>(
    () => new Array(QUESTIONS.length).fill(null)
  );
  const [showResult, setShowResult] = useState(false);

  const current = QUESTIONS[step];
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
    (sum, idx, qIdx) => sum + (idx !== null ? QUESTIONS[qIdx].answers[idx].points : 0),
    0
  );
  const result = getResult(totalScore);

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
            <span className="nd-eyebrow">Readiness quiz</span>
            <h1 data-testid="quiz-title" className="nd-display text-[clamp(36px,4.8vw,56px)]">
              Franchise readiness quiz.{" "}
              <span className="nd-soft">See where you stand.</span>
            </h1>
            <p className="nd-lead">
              Answer {QUESTIONS.length} questions to see how well you align with the New Dawn franchise model.
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-[640px] md:mt-16">
            <div className="mb-3 flex items-center justify-between text-[13px] text-[color:var(--nd-ink-70)]">
              <span>
                {showResult
                  ? "Results"
                  : `Question ${step + 1} of ${QUESTIONS.length}`}
              </span>
              <span className="tabular-nums text-[color:var(--nd-ink-50)]">{Math.round(progress)}%</span>
            </div>
            <Progress
              data-testid="quiz-progress"
              value={progress}
              aria-label="Quiz progress"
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
                    Retake the quiz
                  </Button>
                  <Link href="/contact" data-testid="quiz-cta" className="nd-btn nd-btn-primary">
                    Request the overview deck
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ) : (
              <div data-testid={`quiz-question-${current.id}`}>
                <h2 className="nd-subtitle text-[clamp(23px,2.6vw,28px)]">{current.question}</h2>
                {current.subtitle && <p className="nd-body mt-2">{current.subtitle}</p>}

                <div className="mt-7 grid gap-2" role="group" aria-label={current.question}>
                  {current.answers.map((a, i) => {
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
                        {a.label}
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
                    Back
                  </Button>
                  <Button
                    data-testid="quiz-next"
                    className="min-h-[42px] gap-2 px-5 text-[15px]"
                    onClick={goNext}
                    disabled={!canGoNext}
                  >
                    {isLast ? "See results" : "Next"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            <p className="nd-fine mt-10 text-center">
              This quiz is a general guide to fit with the franchise model. It is not legal or immigration advice.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
