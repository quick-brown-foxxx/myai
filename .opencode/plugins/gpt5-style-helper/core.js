import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const helperMarker = 'MYAI_GPT5_STYLE_HELPER';
export const reminderMarker = 'MYAI_GPT5_STYLE_REMINDER';

const defaultOptions = {
  modelPattern: '(^|/)gpt-5([.-]|$)',
  tokenInterval: 25_000,
  turnInterval: 3,
};

const defaultBaseDir = path.dirname(fileURLToPath(import.meta.url));

const resolveBaseDir = (baseDir) => {
  if (!baseDir) return defaultBaseDir;
  if (baseDir instanceof URL) return fileURLToPath(baseDir);
  return path.resolve(String(baseDir));
};

const readPromptFile = (baseDir, filename) => fs.readFileSync(path.join(baseDir, filename), 'utf8').trim();

const withMarker = (marker, content) => `<${marker}>\n${content}\n</${marker}>`;

export const getModelID = (model) => model?.id ?? model?.modelID ?? model?.model?.id ?? '';

export const isTextPart = (part) => part?.type === 'text' && typeof part.text === 'string';

const isUserRole = (message) => message?.info?.role === 'user' || message?.role === 'user';

const includesMarker = (message, marker) =>
  message?.parts?.some((part) => isTextPart(part) && part.text.includes(marker)) ?? false;

const hasCompactionContinue = (message) =>
  message?.parts?.some((part) => part?.metadata?.compaction_continue === true) ?? false;

const estimateTokens = (messages) => {
  const chars = messages.reduce((sum, message) => {
    const textChars = (message.parts ?? [])
      .filter(isTextPart)
      .reduce((partSum, part) => partSum + part.text.length, 0);
    return sum + textChars;
  }, 0);

  return Math.ceil(chars / 4);
};

const countUserMessages = (messages) => messages.filter(isUserRole).length;

const latestUserIndex = (messages) => {
  for (let index = messages.length - 1; index >= 0; index--) {
    if (isUserRole(messages[index])) return index;
  }
  return -1;
};

const firstUserIndex = (messages) => {
  for (let index = 0; index < messages.length; index++) {
    if (isUserRole(messages[index])) return index;
  }
  return -1;
};

const lastReminderIndex = (messages, beforeIndex) => {
  for (let index = beforeIndex; index >= 0; index--) {
    if (includesMarker(messages[index], reminderMarker)) return index;
  }
  return -1;
};

const shouldRemind = (messages, latestIndex, options) => {
  const latest = messages[latestIndex];
  if (hasCompactionContinue(latest)) return true;

  const previousReminder = lastReminderIndex(messages, latestIndex);
  const sinceReminder = messages.slice(previousReminder + 1, latestIndex + 1);

  return (
    estimateTokens(sinceReminder) >= options.tokenInterval ||
    countUserMessages(sinceReminder) >= options.turnInterval
  );
};

const injectedPart = (ref, suffix, text) => ({
  ...ref,
  id: ref?.id ? `${ref.id}-${suffix}` : suffix,
  type: 'text',
  synthetic: true,
  text,
});

export const createGpt5StyleHelperPlugin = async (input = {}) => {
  const options = { ...defaultOptions, ...input };
  const baseDir = resolveBaseDir(options.baseDir);
  const modelPattern = new RegExp(options.modelPattern);
  const fullHelper = withMarker(helperMarker, readPromptFile(baseDir, 'style-helper.md'));
  const reminder = `${withMarker(reminderMarker, readPromptFile(baseDir, 'style-reminder.md'))}\n\n${fullHelper}`;
  const systemInjectedSessions = new Set();
  const matchesModel = (model) => modelPattern.test(getModelID(model));

  return {
    'experimental.chat.system.transform': async ({ sessionID, model }, output) => {
      if (!matchesModel(model)) return;
      if (output.system.some((text) => typeof text === 'string' && text.includes(helperMarker))) return;

      output.system.push(fullHelper);
      if (sessionID) systemInjectedSessions.add(sessionID);
    },

    'experimental.chat.messages.transform': async (_input, output) => {
      const messages = output.messages ?? [];
      const index = latestUserIndex(messages);
      if (index === -1) return;

      const latest = messages[index];
      if (!matchesModel(latest.info?.model ?? latest.model)) return;
      if (!latest.parts?.length) return;

      const firstIndex = firstUserIndex(messages);
      const first = messages[firstIndex];
      const sessionID = latest.info?.sessionID ?? latest.sessionID;
      const shouldUseMessageFallback = !sessionID || !systemInjectedSessions.has(sessionID);
      if (shouldUseMessageFallback && first?.parts?.length && !messages.some((message) => includesMarker(message, helperMarker))) {
        const ref = first.parts.find(isTextPart) ?? first.parts[0];
        first.parts.unshift(injectedPart(ref, 'myai-gpt5-style-helper', fullHelper));
      }

      if (includesMarker(latest, reminderMarker)) return;
      if (!shouldRemind(messages, index, options)) return;

      const ref = latest.parts.find(isTextPart) ?? latest.parts[0];
      latest.parts.push(injectedPart(ref, 'myai-gpt5-style-reminder', reminder));
    },
  };
};

// V2 adapters: session context events carry `system` parts and `messages` with
// `role`/`content` instead of V1's `info`/`parts`.

const v2Parts = (message) => message?.content ?? [];
const v2Text = (parts) => parts.filter(isTextPart).reduce((sum, part) => sum + part.text.length, 0);
const v2IncludesMarker = (message, marker) =>
  v2Parts(message).some((part) => isTextPart(part) && part.text.includes(marker));
const v2IsUser = (message) => message?.role === 'user';
const v2HasCompactionContinue = (message) =>
  message?.metadata?.compaction_continue === true
  || v2Parts(message).some((part) => part?.metadata?.compaction_continue === true);
const v2LatestUserIndex = (messages) => {
  for (let index = messages.length - 1; index >= 0; index--) {
    if (v2IsUser(messages[index])) return index;
  }
  return -1;
};
const v2FirstUserIndex = (messages) => {
  for (let index = 0; index < messages.length; index++) {
    if (v2IsUser(messages[index])) return index;
  }
  return -1;
};

const shouldRemindV2 = (messages, latestIndex, options) => {
  const latest = messages[latestIndex];
  if (v2HasCompactionContinue(latest)) return true;

  let previousReminder = -1;
  for (let index = latestIndex; index >= 0; index--) {
    if (v2IncludesMarker(messages[index], reminderMarker)) {
      previousReminder = index;
      break;
    }
  }

  const sinceReminder = messages.slice(previousReminder + 1, latestIndex + 1);
  const tokens = Math.ceil(sinceReminder.reduce((sum, message) => sum + v2Text(v2Parts(message)), 0) / 4);
  const turns = sinceReminder.filter(v2IsUser).length;

  return tokens >= options.tokenInterval || turns >= options.turnInterval;
};

const systemHasMarker = (system) =>
  system.some((part) => typeof part?.text === 'string' && part.text.includes(helperMarker));

export const createGpt5StyleContextHook = (input = {}) => {
  const options = { ...defaultOptions, ...input };
  const baseDir = resolveBaseDir(options.baseDir);
  const modelPattern = new RegExp(options.modelPattern);
  const fullHelper = withMarker(helperMarker, readPromptFile(baseDir, 'style-helper.md'));
  const reminder = `${withMarker(reminderMarker, readPromptFile(baseDir, 'style-reminder.md'))}\n\n${fullHelper}`;
  const systemInjectedSessions = new Set();
  const matchesModel = (model) => modelPattern.test(getModelID(model));

  return (event = {}) => {
    const { model, sessionID } = event;
    if (!matchesModel(model)) return;

    const system = event.system;
    if (Array.isArray(system) && !systemHasMarker(system)) {
      system.push({ type: 'text', text: fullHelper });
      if (sessionID) systemInjectedSessions.add(sessionID);
    }

    const messages = event.messages;
    if (!Array.isArray(messages)) return;
    const index = v2LatestUserIndex(messages);
    if (index === -1) return;

    const latest = messages[index];
    if (!v2Parts(latest).length) return;

    const first = messages[v2FirstUserIndex(messages)];
    const shouldUseMessageFallback = !sessionID || !systemInjectedSessions.has(sessionID);
    if (
      shouldUseMessageFallback &&
      v2Parts(first).length &&
      !messages.some((message) => v2IncludesMarker(message, helperMarker))
    ) {
      first.content.unshift({ type: 'text', text: fullHelper });
    }

    if (v2IncludesMarker(latest, reminderMarker)) return;
    if (!shouldRemindV2(messages, index, options)) return;

    latest.content.push({ type: 'text', text: reminder });
  };
};
