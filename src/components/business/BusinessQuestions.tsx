import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Send, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { askBusinessQuestion } from "@/lib/business-questions.functions";
import { formatDate } from "@/lib/format";
import type { AnswerSource } from "@/lib/business-questions";

type Exchange = { question: string; answer: string; sources: AnswerSource[] };

export function BusinessQuestions({ id, name }: { id: string; name: string }) {
  const ask = useServerFn(askBusinessQuestion);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const submitted = question.trim();
    if (!submitted || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await ask({ data: { id, question: submitted } });
      if (result.error) { setError(result.error); return; }
      setExchanges(previous => [...previous, { question: submitted, answer: result.answer, sources: result.sources }]);
      setQuestion("");
    } catch {
      setError("Your question couldn't be sent. Please try again later.");
    } finally { setBusy(false); }
  }

  return (
    <section aria-labelledby="business-questions" className="no-print mt-10 border-t border-border pt-8">
      <h2 id="business-questions" className="flex items-center gap-2 text-2xl font-semibold"><MessageCircle className="size-6 text-primary" /> Questions about {name}</h2>
      <div className="mt-5 space-y-6" role="log" aria-live="polite" aria-label="Business answers" aria-busy={busy}>
        {exchanges.map((exchange, index) => (
          <article key={index} className="border-l-2 border-primary/30 pl-4">
            <h3 className="break-words font-sans text-base font-semibold">{exchange.question}</h3>
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed">{exchange.answer}</p>
            <p className="mt-3 text-xs text-muted-foreground">AI answer · based on this listing, not a message from the business</p>
            {exchange.sources.length ? <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{exchange.sources.map(source => <li key={source.field}>{source.label}: {source.source}{source.asOf ? ` · as of ${formatDate(source.asOf)}` : " · date not recorded"}</li>)}</ul> : null}
          </article>
        ))}
      </div>
      <form onSubmit={submit} className="mt-5 max-w-2xl">
        <label htmlFor="business-question" className="text-sm font-semibold">Your question</label>
        <Textarea id="business-question" value={question} onChange={event => setQuestion(event.target.value)} placeholder="What services are available?" maxLength={1000} required disabled={busy} className="mt-2 min-h-24 bg-card" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Avoid sharing personal details.</p>
          <Button type="submit" disabled={busy || !question.trim()}>{busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Send />}{busy ? "Finding answer…" : "Ask question"}</Button>
        </div>
        {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      </form>
    </section>
  );
}