'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';

import type * as BaseParts from '@/registry/bases/base/rich-text-editor/rich-text-editor';

export type Parts = typeof BaseParts;

const ALL = ['bold', 'italic', 'underline', 'strike', 'code', 'history'] as const;

const STATE_FEATURES = [...ALL, 'link'] as const;

const BLOCK_FEATURES = [
  'bold',
  'history',
  'heading',
  'bulletList',
  'orderedList',
  'blockquote',
  'link',
] as const;

function Value({ parts, id }: { parts: Parts; id: string }) {
  const state = parts.useRichTextEditor();
  return (
    <output data-testid={`${id}-value`} className="block text-xs break-all">
      {state.value}
    </output>
  );
}

function FullToolbar({ parts }: { parts: Parts }) {
  const {
    RichTextEditorToolbar,
    RichTextEditorBold,
    RichTextEditorItalic,
    RichTextEditorUnderline,
    RichTextEditorStrike,
    RichTextEditorCode,
    RichTextEditorSeparator,
    RichTextEditorUndo,
    RichTextEditorRedo,
  } = parts;
  return (
    <RichTextEditorToolbar>
      <RichTextEditorBold />
      <RichTextEditorItalic />
      <RichTextEditorUnderline />
      <RichTextEditorStrike />
      <RichTextEditorCode />
      <RichTextEditorSeparator />
      <RichTextEditorUndo />
      <RichTextEditorRedo />
    </RichTextEditorToolbar>
  );
}

function Basic({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent } = parts;
  return (
    <section aria-label="Basic" className="space-y-1">
      <Button type="button">Before basic</Button>
      <Field>
        <FieldLabel id="basic-label">Basic</FieldLabel>
        <RichTextEditorRoot features={ALL}>
          <FullToolbar parts={parts} />
          <RichTextEditorContent aria-labelledby="basic-label" placeholder="Type here" />
          <Value parts={parts} id="basic" />
        </RichTextEditorRoot>
      </Field>
      <Button type="button">After basic</Button>
    </section>
  );
}

function Echo({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent } = parts;
  const [value, setValue] = useState('');
  const [calls, setCalls] = useState(0);
  return (
    <section aria-label="Echo" className="space-y-1">
      <Field>
        <FieldLabel id="echo-label">Echo</FieldLabel>
        <RichTextEditorRoot
          features={['bold']}
          value={value}
          onValueChange={(next) => {
            setCalls((count) => count + 1);
            setValue(next);
          }}
        >
          <RichTextEditorContent aria-labelledby="echo-label" />
        </RichTextEditorRoot>
      </Field>
      <output data-testid="echo-calls">{calls}</output>
      <output data-testid="echo-value" className="block text-xs break-all">
        {value}
      </output>
      {/* HTML input on purpose: an external value replaces the document without an echo */}
      <Button type="button" onClick={() => setValue('<p>external</p>')}>
        Set external value
      </Button>
    </section>
  );
}

function NativeForm({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorInput } = parts;
  const [ready, setReady] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(JSON.stringify([...new FormData(event.currentTarget).entries()]));
  };
  return (
    <section aria-label="Native form" className="space-y-1">
      <form onSubmit={handleSubmit} data-testid="native-form">
        <Field>
          <FieldLabel id="native-label">Native</FieldLabel>
          {/* HTML input on purpose: reset must restore this defaultValue */}
          <RichTextEditorRoot features={ALL} defaultValue="<p>default</p>" onReadyChange={setReady}>
            <FullToolbar parts={parts} />
            <RichTextEditorContent aria-labelledby="native-label" />
            <RichTextEditorInput name="notes" />
            <Value parts={parts} id="native" />
          </RichTextEditorRoot>
        </Field>
        <Button type="submit" disabled={!ready}>
          Submit native
        </Button>
        <Button type="reset" disabled={!ready}>
          Reset native
        </Button>
      </form>
      <output data-testid="native-submitted" className="block text-xs break-all">
        {submitted}
      </output>
      <output data-testid="native-ready">{String(ready)}</output>
    </section>
  );
}

function External({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorInput } = parts;
  const [owner, setOwner] = useState('form-a');
  const [showLate, setShowLate] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      `${event.currentTarget.id}:${JSON.stringify([...new FormData(event.currentTarget).entries()])}`
    );
  };
  return (
    <section aria-label="External form" className="space-y-1">
      <Field>
        <FieldLabel id="external-label">External</FieldLabel>
        {/* HTML input on purpose: reset through an external form owner restores this defaultValue */}
        <RichTextEditorRoot features={['bold']} defaultValue="<p>external default</p>">
          <RichTextEditorContent aria-labelledby="external-label" />
          <RichTextEditorInput name="notes" form={owner} />
        </RichTextEditorRoot>
      </Field>
      <form id="form-a" onSubmit={handleSubmit} />
      <form id="form-b" onSubmit={handleSubmit} />
      {showLate && <form id="late-form" onSubmit={handleSubmit} />}
      <Button type="submit" form="form-a">
        Submit form A
      </Button>
      <Button type="reset" form="form-a">
        Reset form A
      </Button>
      <Button type="submit" form="form-b">
        Submit form B
      </Button>
      <Button type="reset" form="form-b">
        Reset form B
      </Button>
      <Button type="submit" form="late-form">
        Submit late form
      </Button>
      <Button type="reset" form="late-form">
        Reset late form
      </Button>
      <Button type="button" onClick={() => setOwner('form-b')}>
        Use form B
      </Button>
      <Button type="button" onClick={() => setOwner('late-form')}>
        Use late form
      </Button>
      <Button type="button" onClick={() => setShowLate(true)}>
        Add late form
      </Button>
      <output data-testid="external-submitted" className="block text-xs break-all">
        {submitted}
      </output>
    </section>
  );
}

function States({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorInput } = parts;
  const sections: [string, ReactNode][] = [
    [
      'Disabled',
      // HTML input on purpose: a disabled editor cannot be typed into
      <RichTextEditorRoot
        key="d"
        features={STATE_FEATURES}
        disabled
        defaultValue='<p>disabled text <a href="https://example.com/disabled">disabled link</a></p>'
      >
        <FullToolbar parts={parts} />
        <RichTextEditorContent aria-label="Disabled editor" />
        <RichTextEditorInput name="disabled-notes" />
      </RichTextEditorRoot>,
    ],
    [
      'Read-only',
      <RichTextEditorRoot
        key="r"
        features={STATE_FEATURES}
        readOnly
        // HTML input on purpose: a read-only editor cannot be typed into
        defaultValue="<p>read only text</p>"
      >
        <FullToolbar parts={parts} />
        <RichTextEditorContent aria-label="Read-only editor" />
        <RichTextEditorInput name="readonly-notes" />
      </RichTextEditorRoot>,
    ],
  ];
  const [submitted, setSubmitted] = useState<string | null>(null);
  return (
    <form
      aria-label="States"
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(JSON.stringify([...new FormData(event.currentTarget).entries()]));
      }}
    >
      {sections.map(([title, node]) => (
        <div key={title}>
          <p className="text-sm">{title}</p>
          {node}
        </div>
      ))}
      <Button type="submit">Submit states</Button>
      <output data-testid="states-submitted" className="block text-xs break-all">
        {submitted}
      </output>
    </form>
  );
}

function Blocks({ parts }: { parts: Parts }) {
  const {
    RichTextEditorRoot,
    RichTextEditorContent,
    RichTextEditorToolbar,
    RichTextEditorBold,
    RichTextEditorHeading,
    RichTextEditorBulletList,
    RichTextEditorOrderedList,
    RichTextEditorBlockquote,
    RichTextEditorLink,
    RichTextEditorSeparator,
    RichTextEditorUndo,
  } = parts;
  const [blurs, setBlurs] = useState(0);
  return (
    <section aria-label="Blocks" className="space-y-1">
      <Button type="button">Before blocks</Button>
      <Field>
        <FieldLabel id="blocks-label">Blocks</FieldLabel>
        <RichTextEditorRoot features={BLOCK_FEATURES} onBlur={() => setBlurs((count) => count + 1)}>
          <RichTextEditorToolbar>
            <RichTextEditorBold />
            <RichTextEditorSeparator />
            <RichTextEditorHeading level={1} />
            <RichTextEditorHeading level={2} />
            <RichTextEditorHeading level={3} />
            <RichTextEditorSeparator />
            <RichTextEditorBulletList />
            <RichTextEditorOrderedList />
            <RichTextEditorBlockquote />
            <RichTextEditorSeparator />
            <RichTextEditorLink />
            <RichTextEditorUndo />
          </RichTextEditorToolbar>
          <RichTextEditorContent aria-labelledby="blocks-label" />
          <Value parts={parts} id="blocks" />
        </RichTextEditorRoot>
      </Field>
      <output data-testid="blocks-blur-count">{blurs}</output>
      <Button type="button">After blocks</Button>
    </section>
  );
}

function Paste({ parts }: { parts: Parts }) {
  const {
    RichTextEditorRoot,
    RichTextEditorContent,
    RichTextEditorToolbar,
    RichTextEditorBold,
    RichTextEditorItalic,
  } = parts;
  return (
    <section aria-label="Paste" className="space-y-1">
      <Field>
        <FieldLabel id="paste-label">Paste</FieldLabel>
        <RichTextEditorRoot features={['bold']}>
          <RichTextEditorToolbar>
            <RichTextEditorBold />
            <RichTextEditorItalic />
          </RichTextEditorToolbar>
          <RichTextEditorContent aria-labelledby="paste-label" />
          <Value parts={parts} id="paste" />
        </RichTextEditorRoot>
      </Field>
    </section>
  );
}

function Defaults({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorToolbar, RichTextEditorBold } =
    parts;
  return (
    <section aria-label="Defaults" className="space-y-1">
      <Field>
        <FieldLabel id="defaults-label">Defaults</FieldLabel>
        <RichTextEditorRoot>
          <RichTextEditorToolbar>
            <RichTextEditorBold />
          </RichTextEditorToolbar>
          <RichTextEditorContent aria-labelledby="defaults-label" />
          <Value parts={parts} id="defaults" />
        </RichTextEditorRoot>
      </Field>
    </section>
  );
}

function Locks({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorToolbar, RichTextEditorLink } =
    parts;
  const [lock, setLock] = useState<'none' | 'disabled' | 'readOnly'>('none');
  const [blurs, setBlurs] = useState(0);
  return (
    <section aria-label="Locks" className="space-y-1">
      <Button type="button" data-testid="lock-before">
        Before locks
      </Button>
      <Field>
        <FieldLabel id="locks-label">Locks</FieldLabel>
        <RichTextEditorRoot
          features={BLOCK_FEATURES}
          disabled={lock === 'disabled'}
          readOnly={lock === 'readOnly'}
          onBlur={() => setBlurs((count) => count + 1)}
        >
          <RichTextEditorToolbar>
            <RichTextEditorLink />
          </RichTextEditorToolbar>
          <RichTextEditorContent aria-labelledby="locks-label" />
        </RichTextEditorRoot>
      </Field>
      <Button type="button" data-testid="lock-disable" onClick={() => setLock('disabled')}>
        Disable
      </Button>
      <Button type="button" data-testid="lock-readonly" onClick={() => setLock('readOnly')}>
        Make read-only
      </Button>
      <Button
        type="button"
        data-testid="lock-readonly-then-other"
        onClick={() => {
          setLock('readOnly');
          // The parent moves focus on after the lock, in a later frame.
          requestAnimationFrame(() => document.getElementById('locks-other')?.focus());
        }}
      >
        Make read-only and focus the field
      </Button>
      {(['readOnly', 'disabled'] as const).map((next) => (
        <Button
          key={next}
          type="button"
          data-testid={`lock-${next === 'readOnly' ? 'readonly' : 'disable'}-then-frame`}
          onClick={() => {
            // The lock commits, then focus moves to a control inside the frame, so the field blurs
            // with no related target (focusing the frame element itself names it as the target).
            flushSync(() => setLock(next));
            document
              .querySelector<HTMLIFrameElement>('#locks-frame')
              ?.contentDocument?.querySelector<HTMLElement>('button')
              ?.focus();
          }}
        >
          Lock {next} and focus the frame
        </Button>
      ))}
      <input id="locks-other" type="search" aria-label="Other field" className="border" />
      <iframe
        id="locks-frame"
        data-testid="locks-iframe"
        title="Locks frame"
        srcDoc="<button>In frame</button>"
        className="h-10 w-40"
      />
      <output data-testid="locks-blur-count">{blurs}</output>
    </section>
  );
}

function Both({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent } = parts;
  return (
    <section aria-label="Both locks" className="space-y-1">
      <Button type="button">Before both</Button>
      <Field>
        <FieldLabel id="both-label">Both</FieldLabel>
        {/* HTML input on purpose: a disabled read-only editor cannot be typed into */}
        <RichTextEditorRoot features={BLOCK_FEATURES} disabled readOnly defaultValue="<p>both</p>">
          <RichTextEditorContent aria-labelledby="both-label" />
        </RichTextEditorRoot>
      </Field>
    </section>
  );
}

function Blur({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent } = parts;
  const [blurs, setBlurs] = useState(0);
  return (
    <section aria-label="Blur" className="space-y-1">
      <Field>
        <FieldLabel id="blur-label">Blur</FieldLabel>
        <RichTextEditorRoot features={ALL} onBlur={() => setBlurs((count) => count + 1)}>
          <FullToolbar parts={parts} />
          <RichTextEditorContent aria-labelledby="blur-label" />
        </RichTextEditorRoot>
      </Field>
      <output data-testid="blur-count">{blurs}</output>
      <Button type="button">Outside blur</Button>
    </section>
  );
}

function BubbleEditor({
  parts,
  id,
  title,
  onBlur,
}: {
  parts: Parts;
  id: string;
  title: string;
  onBlur?: () => void;
}) {
  const {
    RichTextEditorRoot,
    RichTextEditorContent,
    RichTextEditorToolbar,
    RichTextEditorBubbleMenu,
    RichTextEditorBold,
    RichTextEditorItalic,
    RichTextEditorLink,
  } = parts;
  return (
    <Field>
      <FieldLabel id={`${id}-label`}>{title}</FieldLabel>
      <RichTextEditorRoot onBlur={onBlur} defaultValue="<p>alpha beta gamma</p><p>second line</p>">
        <RichTextEditorToolbar aria-label={`${title} toolbar`}>
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorLink />
        </RichTextEditorToolbar>
        <RichTextEditorContent aria-labelledby={`${id}-label`} />
        <RichTextEditorBubbleMenu aria-label={`${title} bubble`}>
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorLink />
        </RichTextEditorBubbleMenu>
        <Value parts={parts} id={id} />
      </RichTextEditorRoot>
    </Field>
  );
}

function Bubble({ parts }: { parts: Parts }) {
  const [blurs, setBlurs] = useState(0);
  return (
    <section aria-label="Bubble" className="space-y-1">
      <Button type="button">Before bubble</Button>
      <BubbleEditor
        parts={parts}
        id="bubble"
        title="Bubble"
        onBlur={() => setBlurs((count) => count + 1)}
      />
      <output data-testid="bubble-blur-count">{blurs}</output>
      <Button type="button">After bubble</Button>
    </section>
  );
}

function BubbleTwo({ parts }: { parts: Parts }) {
  return (
    <section aria-label="Bubble pair" className="space-y-1">
      <BubbleEditor parts={parts} id="pair-a" title="Pair A" />
      <BubbleEditor parts={parts} id="pair-b" title="Pair B" />
    </section>
  );
}

function BubbleOnly({ parts }: { parts: Parts }) {
  const {
    RichTextEditorRoot,
    RichTextEditorContent,
    RichTextEditorBubbleMenu,
    RichTextEditorBold,
    RichTextEditorItalic,
    RichTextEditorLink,
  } = parts;
  return (
    <section aria-label="Bubble only" className="space-y-1">
      <Field>
        <FieldLabel id="bubble-only-label">Bubble only</FieldLabel>
        <RichTextEditorRoot defaultValue="<p>select some words here</p>">
          <RichTextEditorContent aria-labelledby="bubble-only-label" />
          <RichTextEditorBubbleMenu>
            <RichTextEditorBold />
            <RichTextEditorItalic />
            <RichTextEditorLink />
          </RichTextEditorBubbleMenu>
          <Value parts={parts} id="bubble-only" />
        </RichTextEditorRoot>
      </Field>
    </section>
  );
}

function Count({ parts }: { parts: Parts }) {
  const { RichTextEditorRoot, RichTextEditorContent, RichTextEditorCharacterCount } = parts;
  const [status, setStatus] = useState(0);
  return (
    <section aria-label="Count" className="space-y-2">
      <Field>
        <FieldLabel id="count-chars-label">Characters</FieldLabel>
        <RichTextEditorRoot>
          <RichTextEditorContent aria-labelledby="count-chars-label" />
          <RichTextEditorCharacterCount limit={20} />
          <Value parts={parts} id="count-chars" />
        </RichTextEditorRoot>
      </Field>
      <Field>
        <FieldLabel id="count-words-label">Words</FieldLabel>
        <RichTextEditorRoot>
          <RichTextEditorContent aria-labelledby="count-words-label" />
          <RichTextEditorCharacterCount limit={5} mode="words" />
        </RichTextEditorRoot>
      </Field>
      <Field>
        <FieldLabel id="count-free-label">No limit</FieldLabel>
        <RichTextEditorRoot defaultValue="<p>one two three</p>">
          <RichTextEditorContent aria-labelledby="count-free-label" />
          <RichTextEditorCharacterCount mode="words" />
        </RichTextEditorRoot>
      </Field>
      <Field>
        <FieldLabel id="count-custom-label">Custom</FieldLabel>
        <RichTextEditorRoot features={['bold', 'characterCount']}>
          <RichTextEditorContent aria-labelledby="count-custom-label" />
          <RichTextEditorCharacterCount limit={10}>
            {({ count, remaining }) => `${count} typed, ${remaining} left`}
          </RichTextEditorCharacterCount>
        </RichTextEditorRoot>
      </Field>
      <Field>
        <FieldLabel id="count-over-label">Over the limit</FieldLabel>
        <RichTextEditorRoot defaultValue="<p>this starts over the limit</p>">
          <RichTextEditorContent aria-labelledby="count-over-label" />
          <RichTextEditorCharacterCount limit={10} />
        </RichTextEditorRoot>
      </Field>
      <Field>
        <FieldLabel id="count-limit-label">Changing limit</FieldLabel>
        <RichTextEditorRoot>
          <RichTextEditorContent aria-labelledby="count-limit-label" />
          <RichTextEditorCharacterCount limit={status === 0 ? 5 : 8} />
        </RichTextEditorRoot>
      </Field>
      <Button type="button" onClick={() => setStatus(1)}>
        Raise the limit
      </Button>
    </section>
  );
}

export function Scenarios({ parts }: { parts: Parts }) {
  return (
    <main className="max-w-xl space-y-6 p-4">
      <Basic parts={parts} />
      <Echo parts={parts} />
      <NativeForm parts={parts} />
      <External parts={parts} />
      <States parts={parts} />
      <Blocks parts={parts} />
      <Paste parts={parts} />
      <Defaults parts={parts} />
      <Locks parts={parts} />
      <Both parts={parts} />
      <Blur parts={parts} />
      <Bubble parts={parts} />
      <BubbleTwo parts={parts} />
      <BubbleOnly parts={parts} />
      <Count parts={parts} />
    </main>
  );
}
