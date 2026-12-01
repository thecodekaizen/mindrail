import { useStore } from '../lib/store';
import { itemKey } from '../lib/model';
import type { Quiz as QuizData } from '../lib/schema';
import { Inline, Paragraphs } from './RichText';
import { Icon } from './Icon';

export function Quiz({ quiz, date }: { quiz: QuizData; date: string }) {
  const { data, answerQuiz } = useStore();
  const answered = data.quiz[itemKey(date, quiz.id)];
  const letters = 'ABCDE';

  return (
    <section className="quiz" aria-labelledby={`q-${quiz.id}`}>
      <div className="label">Knowledge check</div>
      <p className="quiz-q" id={`q-${quiz.id}`}>
        <Inline text={quiz.question} />
      </p>
      <div className="quiz-options" role="group" aria-label="Answers">
        {quiz.options.map((opt, i) => {
          const state = !answered ? '' : i === quiz.answer ? 'correct' : i === answered.choice ? 'wrong' : '';
          return (
            <button key={i} type="button" className={`quiz-option ${state}`} disabled={!!answered} onClick={() => answerQuiz(date, quiz.id, i, i === quiz.answer)} aria-pressed={answered?.choice === i}>
              <span className="letter" aria-hidden="true">
                {state === 'correct' ? <Icon name="check" size={14} /> : state === 'wrong' ? <Icon name="x" size={14} /> : letters[i]}
              </span>
              <span>
                <Inline text={opt} />
              </span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="quiz-explain" aria-live="polite">
          <strong className={answered.correct ? 'pass' : 'fail'}>{answered.correct ? 'Correct.' : 'Not quite.'}</strong> <Paragraphs text={quiz.explanation} className="" />
        </div>
      )}
    </section>
  );
}
