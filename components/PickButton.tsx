// components/PickButton.tsx
interface Props {
  onPick: () => void
  loading: boolean
  hasQuestion: boolean
}

export default function PickButton({ onPick, loading, hasQuestion }: Props) {
  return (
    <button
      onClick={onPick}
      disabled={loading}
      className="w-full py-4 rounded-2xl bg-gray-900 text-white text-lg font-medium disabled:opacity-40 active:scale-95 transition-transform"
    >
      {loading ? '...' : hasQuestion ? 'Pick Another' : 'Pick a Question'}
    </button>
  )
}
