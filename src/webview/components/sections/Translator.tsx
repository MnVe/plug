import React, { useEffect, useState } from 'react';
import IconButton from '../common/IconButton';

export type TranslateDirection = 'auto' | 'zh2en' | 'en2zh';

type TranslatorProps = {
  sourceText: string;
  resultText: string;
  isTranslating: boolean;
  onTranslate: (text: string, direction: TranslateDirection) => void;
  onTranslateSelection: () => void;
  onClearResult: () => void;
  onCopy: (text: string) => void;
  onReplace: (text: string) => void;
  onNewDoc: (text: string) => void;
};

const Translator = ({
  sourceText,
  resultText,
  isTranslating,
  onTranslate,
  onTranslateSelection,
  onClearResult,
  onCopy,
  onReplace,
  onNewDoc
}: TranslatorProps) => {
  const [draftSourceText, setDraftSourceText] = useState('');
  const [direction, setDirection] = useState<TranslateDirection>('auto');
  const sourceCount = draftSourceText.trim().length;
  const resultCount = resultText.trim().length;

  useEffect(() => {
    if (sourceText.trim() && sourceText !== draftSourceText) {
      setDraftSourceText(sourceText);
    }
  }, [sourceText, draftSourceText]);

  const handleClear = () => {
    setDraftSourceText('');
    onClearResult();
  };

  return (
    <div className="translator">
      <div className="translator-toolbar">
        <select
          className="select"
          aria-label="翻译方向"
          value={direction}
          onChange={(event) => setDirection(event.target.value as TranslateDirection)}
        >
          <option value="auto">自动</option>
          <option value="zh2en">中文 -&gt; 英文</option>
          <option value="en2zh">英文 -&gt; 中文</option>
        </select>
        <IconButton
          label={isTranslating ? '翻译中...' : '翻译'}
          kind="primary"
          onClick={() => onTranslate(draftSourceText, direction)}
          disabled={isTranslating || !draftSourceText.trim()}
        />
        <IconButton
          label="翻译选区"
          onClick={onTranslateSelection}
          disabled={isTranslating}
        />
        <IconButton
          label="清空"
          onClick={handleClear}
          disabled={!draftSourceText.trim() && !resultText.trim()}
        />
      </div>
      <div className="translator-grid">
        <label className="field">
          <span>原文</span>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-inline-action"
              rows={4}
              value={draftSourceText}
              onChange={(event) => setDraftSourceText(event.target.value)}
              placeholder="粘贴或输入需要翻译的文本"
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制原文"
              aria-label="复制原文"
              onClick={() => onCopy(draftSourceText)}
              disabled={!draftSourceText.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="translator-meta">字数：{sourceCount}</div>
        </label>
        <label className="field">
          <span>译文</span>
          <div className="textarea-wrap">
            <textarea
              className="textarea is-result is-inline-action"
              rows={4}
              value={resultText}
              onChange={() => undefined}
              placeholder="翻译结果"
              readOnly
            />
            <button
              type="button"
              className="textarea-copy-button"
              title="复制译文"
              aria-label="复制译文"
              onClick={() => onCopy(resultText)}
              disabled={!resultText.trim()}
            >
              ⧉
            </button>
          </div>
          <div className="translator-meta">字数：{resultCount}</div>
        </label>
      </div>
      <div className="translator-hint">移动到输入框右上角可复制内容。</div>
      <div className="translator-row">
        <IconButton label="替换选区" onClick={() => onReplace(resultText)} disabled={!resultText} />
        <IconButton
          label="新建译文"
          onClick={() => onNewDoc(resultText)}
          disabled={!resultText}
        />
      </div>
    </div>
  );
};

export default Translator;
