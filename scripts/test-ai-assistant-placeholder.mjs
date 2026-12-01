import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';

async function source(path) {
  return readFile(new URL(path, import.meta.url), 'utf8');
}

const newsroom = await source('../app/newsroom.tsx');
const siteCopy = await source('../lib/site-copy.ts');
const assistant = await source('../components/news/ai-assistant-placeholder.tsx');
const styles = await source('../components/news/ai-assistant-placeholder.module.css');
const assistantApiRoute = new URL('../app/api/assistant/route.ts', import.meta.url);

assert.doesNotMatch(newsroom, /^['"]use client['"]/m, 'Newsroom remains a server-compatible component');
assert.match(newsroom, /import AiAssistantPlaceholder from '@\/components\/news\/ai-assistant-placeholder'/, 'Newsroom imports the isolated placeholder');

const aiCard = newsroom.indexOf('<AiAssistantPlaceholder enabled={assistantEnabled}');
const explainer = newsroom.indexOf('<div className="archive-explainer">');
const railFooter = newsroom.indexOf('<div className="rail-foot">');
assert.ok(explainer >= 0 && explainer < railFooter && aiCard > railFooter, 'the grouped-story explainer remains in the rail while AI moves to the floating layer');
assert.ok(/\{copy\.newsExplainerTitle\}/.test(newsroom) && /newsExplainerTitle:'같은 소식은 하나로\.'/.test(siteCopy), 'the existing archive explainer remains');

assert.match(assistant, /AI 도우미 열기/, 'the AI entry button is present');
assert.match(assistant, /aria-haspopup="dialog"/, 'the entry button identifies its dialog');
assert.match(assistant, /<DialogTrigger asChild>/, 'the entry button uses the existing dialog pattern');
assert.match(assistant, /COMING SOON/, 'the dialog clearly marks the placeholder');
assert.match(assistant, /if\(enabled\)return <AssistantOverlay/, 'enabled entry opens the shared conversation overlay');
assert.match(newsroom, /assistantEnabled=false/, 'launcher fails closed without a server-owned flag');
assert.match(await source('../app/page.tsx'), /assistantRetrievalConfig\(\)\.enabled/, 'the server passes its disabled-by-default flag');
assert.match(await source('../app/assistant/page.tsx'), /freeAssistantApproved&&assistantRetrievalConfig\(\)\.enabled\?<FreeAssistantWorkspace/, 'direct assistant access is gated server-side');
assert.match(assistant, /AI 도우미는 준비 중입니다\./, 'the dialog says the assistant is not ready');
assert.match(assistant, /DialogClose asChild[\s\S]*?닫기/, 'the dialog has a labelled close button');
assert.match(assistant, /showCloseButton=\{false\}/, 'the visible close control has a Korean label');
assert.doesNotMatch(assistant, /\bfetch\s*\(|XMLHttpRequest|\/api\/|OPENAI_API_KEY|openai/i, 'the launcher makes no AI/API request');
assert.match(styles, /max-width:\s*calc\(100vw - 2rem\)/, 'the dialog stays within narrow viewports');

let apiRouteExists = true;
try {
  await access(assistantApiRoute);
} catch {
  apiRouteExists = false;
}
assert.equal(apiRouteExists, false, 'there is no AI assistant API route');

console.log('AI assistant launcher and disabled page: 18 assertions passed');
