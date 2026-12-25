import { NextStep } from '@/components/common/next-step';
import { resultNextSteps } from '@/lib/next-steps';
import type { FIREInput, FIREOutput } from '@/types/fire.types';

interface ResultRelatedProps {
  output: FIREOutput;
  input: FIREInput;
  example?: boolean;
  className?: string;
  embedded?: boolean;
}

export function ResultRelated({ output, input, example, className, embedded }: ResultRelatedProps) {
  return <NextStep items={resultNextSteps(input, output, example)} embedded={embedded} quiet className={className} />;
}
