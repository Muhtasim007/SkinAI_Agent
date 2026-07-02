import React from "react";

interface ClarifyingQuestionCardProps {
  question: string;
  onAnswer: (answer: string) => void;
}

export const ClarifyingQuestionCard: React.FC<ClarifyingQuestionCardProps> = ({
  question,
  onAnswer,
}) => {
  const [value, setValue] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onAnswer(value);
      setValue("");
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 my-2 shadow-sm max-w-md transition-all">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
        Clarifying Question
      </h4>
      <p className="text-sm text-slate-700 dark:text-slate-300 mb-3 font-medium">
        {question}
      </p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type your reply..."
          className="flex-1 px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-850 dark:text-white"
        />
        <button
          type="submit"
          disabled={!value.trim()}
          className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 dark:disabled:bg-indigo-800/50 rounded-lg transition-colors"
        >
          Submit
        </button>
      </form>
    </div>
  );
};
