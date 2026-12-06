import { ApiError } from './errors.js';
import { clientIp, readJson } from './http.js';
import { verifyTurnstile } from './turnstile.js';
import { array, imagePart, number, object, oneOf, text } from './validate.js';
import { redactDeep, redactText } from './redact.js';
import { generateText, generateVision } from './providers/index.js';
import { advisorPrompt, marketPrompt, truthPrompt, visionPrompt } from './prompts.js';
import { advisorShape, marketShape, truthShape, visionShape } from './shapes.js';
import { compareStats } from './market-math.js';

const LANGUAGES = ['English', 'Roman Urdu', 'Urdu'];
const USAGES = ['city', 'mixed', 'highway', 'family'];
const PRIORITIES = ['Fuel economy', 'Reliability', 'Resale', 'Safety', 'Space', 'Performance'];

/* Every AI route verifies the Turnstile token server-side before any provider
   call. The action name binds a token to one surface. Empty tokens, expired
   tokens and reused tokens are all rejected by Cloudflare's Siteverify. */
async function requireTurnstile(request, body, config, deps, action) {
  if (!config.turnstileSecret) return;
  await verifyTurnstile(config, body.turnstileToken, clientIp(request), deps.fetchImpl, action);
}

export async function handleAdvisor(request, env, config, deps) {
  const body = await readJson(request, config.textMaxBytes);
  await requireTurnstile(request, body, config, deps, 'advisor');
  const brief = object(body.brief);
  const language = oneOf(text(brief.language, 30), LANGUAGES, 'English');
  const messages = array(body.messages, 6).map((item) => {
    const message = object(item);
    return {
      role: oneOf(message.role, ['user', 'assistant'], 'user'),
      content: redactText(message.content, 800)
    };
  }).filter((message) => message.content);

  const normalized = {
    budgetMin: number(brief.budgetMin, 0, 1000000000),
    budgetMax: number(brief.budgetMax, 0, 1000000000),
    city: text(brief.city, 60),
    family: number(brief.family, 1, 12),
    usage: oneOf(brief.usage, USAGES, 'mixed'),
    transmission: oneOf(text(brief.transmission, 20), ['Any', 'Automatic', 'Manual'], 'Any'),
    priorities: array(brief.priorities, 6).map((item) => text(item, 40)).filter((item) => PRIORITIES.indexOf(item) !== -1),
    firstCar: brief.firstCar === true,
    language
  };

  await deps.charge();
  const prompt = advisorPrompt({
    brief: redactDeep(normalized),
    messages: messages.map((message) => ({ role: message.role, content: message.content })),
    language
  });
  const result = await generateText(
    env, config,
    Object.assign({ maxTokens: 1400, temperature: 0.35 }, prompt),
    deps,
    advisorShape
  );
  return {
    mode: result.provider,
    data: Object.assign({ language }, result.data),
    meta: { language }
  };
}

export async function handleTruth(request, env, config, deps) {
  const body = await readJson(request, config.textMaxBytes);
  await requireTurnstile(request, body, config, deps, 'truth');
  const details = object(body.details);
  const normalized = {
    make: text(details.make, 60),
    model: text(details.model, 60),
    year: number(details.year, 1980, 2100),
    price: number(details.price, 1, 1000000000),
    mileage: number(details.mileage, 0, 2000000)
  };
  const claims = redactText(body.claims || details.text, 6000);
  const inspection = redactText(body.inspection, 3000);
  if (!claims && !inspection && !normalized.make && !normalized.model && !normalized.year) {
    throw new ApiError(400, 'EMPTY_INPUT', 'Add the seller claims or at least the car’s make, model or year.');
  }
  await deps.charge();
  const prompt = truthPrompt({
    details: redactDeep(normalized),
    claims,
    inspection
  });
  const result = await generateText(
    env, config,
    Object.assign({ maxTokens: 1500, temperature: 0.2 }, prompt),
    deps,
    truthShape
  );
  return { mode: result.provider, data: result.data, meta: {} };
}

export async function handleMarket(request, env, config, deps) {
  const body = await readJson(request, config.textMaxBytes);
  await requireTurnstile(request, body, config, deps, 'market');
  const asking = number(body.asking, 1, 1000000000);
  if (!asking) throw new ApiError(400, 'BAD_ASKING_PRICE', 'Enter a valid asking price.');
  const comparables = array(body.comparables, 10);
  const stats = compareStats(asking, comparables);
  if (!stats.sufficient) {
    throw new ApiError(
      422,
      'INSUFFICIENT_EVIDENCE',
      'At least three valid comparables are needed before AI will describe a range.'
    );
  }
  await deps.charge();
  const prompt = marketPrompt({
    asking,
    comparables: stats.comps.map((row) => ({
      price: row.price,
      year: row.year,
      mileage: row.mileage,
      source: redactText(row.source, 80)
    })),
    stats: {
      count: stats.count,
      median: stats.median,
      min: stats.min,
      max: stats.max,
      q1: stats.q1,
      q3: stats.q3,
      spreadPct: stats.spreadPct,
      positionPct: stats.positionPct
    }
  });
  const result = await generateText(
    env, config,
    Object.assign({ maxTokens: 900, temperature: 0.25 }, prompt),
    deps,
    marketShape
  );
  return {
    mode: result.provider,
    data: Object.assign({}, result.data, {
      stats: {
        count: stats.count,
        median: stats.median,
        min: stats.min,
        max: stats.max,
        q1: stats.q1,
        q3: stats.q3,
        spreadPct: stats.spreadPct,
        positionPct: stats.positionPct
      }
    }),
    meta: { count: stats.count }
  };
}

export async function handleVision(request, env, config, deps) {
  const body = await readJson(request, config.visionMaxBytes);
  /* Consent is checked before the external verification call so an unconsented
     photo never triggers any outbound request. */
  if (body.consent !== true) {
    throw new ApiError(400, 'CONSENT_REQUIRED', 'Explicit consent is required before any photo is analysed.');
  }
  await requireTurnstile(request, body, config, deps, 'vision');
  const rawImages = array(body.images, 3);
  if (!rawImages.length) throw new ApiError(400, 'NO_IMAGES', 'Add at least one photo.');
  const images = rawImages.map(imagePart);
  const context = redactText(body.context, 500);
  await deps.charge();
  const prompt = visionPrompt({ context });
  const result = await generateVision(
    env, config,
    Object.assign({ maxTokens: 1400, temperature: 0.2, images, vision: true }, prompt),
    deps,
    visionShape
  );
  return {
    mode: result.provider,
    data: result.data,
    meta: { photos: images.length }
  };
}

export function healthPayload(config, env) {
  return {
    ok: true,
    service: 'qua-ai',
    version: config.version,
    time: new Date().toISOString(),
    ai: {
      enabled: config.aiEnabled,
      killSwitch: config.killSwitch,
      /* Gemini is disabled by zero-cost policy: never reported as available. */
      gemini: false,
      workersAi: config.hasWorkersAi,
      vision: config.hasWorkersAi,
      turnstile: Boolean(config.turnstileSecret)
    },
    limits: {
      perIpPerDay: config.perIpLimit,
      globalPerDay: config.globalLimit,
      timeoutMs: config.timeoutMs
    },
    storage: {
      rateLimitStore: Boolean(env && env.DB)
    }
  };
}
