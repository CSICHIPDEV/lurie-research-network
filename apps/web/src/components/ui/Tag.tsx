interface TagProps {
  label: string;
  onClick?: () => void;
}

export function Tag({ label, onClick }: TagProps) {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-primary-50 text-primary-700 ${onClick ? 'cursor-pointer hover:bg-primary-100' : ''}`}
    >
      {label}
    </span>
  );
}
