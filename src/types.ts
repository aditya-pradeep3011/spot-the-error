export type Challenge = {
  id: string;
  title: string;
  dateLabel?: string;
  paragraph: string;
  mistake: {
    text: string;
    occurrence: number;
  };
  correctionLabel: string;
  correction: string;
  explanation: string;
  published: boolean;
};

export type Score = {
  id: string;
  challengeId: string;
  nickname: string;
  incorrectAttempts: number;
  completedAt: number;
};