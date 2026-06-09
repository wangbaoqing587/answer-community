import { Link, useNavigate } from 'react-router-dom';
import { voteQuestion } from '../api/questions';
import type { Answer, Question } from '../types';
import MarkdownContent from './MarkdownContent';
import { formatDate, truncate } from '../utils/format';
import Avatar from './Avatar';
import TagList from './TagList';
import { QuestionStats } from './InteractionStats';
import './QuestionCard.css';

interface QuestionCardProps {
  question: Question;
  featuredAnswer?: Answer | null;
}

export default function QuestionCard({ question, featuredAnswer }: QuestionCardProps) {
  const navigate = useNavigate();

  return (
    <article className="question-card">
      <div className="question-card-header">
        <Link to={`/question/${question.id}`} className="question-title">
          {question.title}
        </Link>
        {question.is_solved && <span className="solved-badge">已解决</span>}
      </div>

      <TagList tags={question.tags} />

      <div className="question-excerpt">
        <MarkdownContent content={truncate(question.content, 120)} />
      </div>

      {featuredAnswer && (
        <div className="featured-answer">
          <span className="featured-label">精选回答</span>
          <MarkdownContent content={truncate(featuredAnswer.content, 100)} />
          <span className="featured-author">— {featuredAnswer.author.username}</span>
        </div>
      )}

      <div className="question-card-footer">
        <div className="author-info">
          <Avatar username={question.author.username} avatar={question.author.avatar} size="sm" />
          <span>{question.author.username}</span>
          <span className="dot">·</span>
          <span>{formatDate(question.created_at)}</span>
        </div>
        <QuestionStats
          answersCount={question.answers_count}
          votes={question.votes}
          isVoted={question.is_voted}
          views={question.views}
          onAnswerClick={() => navigate(`/question/${question.id}#answer-form`)}
          onVote={async () => {
            const { data } = await voteQuestion(question.id);
            return { voted: data.voted, votes: data.votes };
          }}
        />
      </div>
    </article>
  );
}
