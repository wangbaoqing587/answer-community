import './TagList.css';

interface TagListProps {
  tags: string[];
  onTagClick?: (tag: string) => void;
  size?: 'sm' | 'md';
}

export default function TagList({ tags, onTagClick, size = 'sm' }: TagListProps) {
  if (!tags.length) return null;

  return (
    <div className={`tag-list tag-list-${size}`}>
      {tags.map((tag) =>
        onTagClick ? (
          <button key={tag} type="button" className="tag" onClick={() => onTagClick(tag)}>
            {tag}
          </button>
        ) : (
          <span key={tag} className="tag">
            {tag}
          </span>
        )
      )}
    </div>
  );
}
