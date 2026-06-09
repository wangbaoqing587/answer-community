import './Avatar.css';

interface AvatarProps {
  username: string;
  avatar?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export default function Avatar({ username, avatar, size = 'md' }: AvatarProps) {
  if (avatar) {
    return <img src={avatar} alt={username} className={`avatar avatar-${size}`} />;
  }
  return (
    <span className={`avatar-placeholder avatar-${size}`}>
      {username?.[0]?.toUpperCase() || '?'}
    </span>
  );
}
