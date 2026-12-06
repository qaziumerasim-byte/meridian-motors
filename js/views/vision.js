import { h, React, Button, Panel, Badge, Notice, Checkbox, Field, Textarea, Icon } from '../ui/components.js';
import { useApp } from '../core/context.js';
import { askVision, aiConfigured, isRateLimited, isAiDisabled, isTurnstileProblem } from '../ai/client.js';
import { useTurnstileGate } from '../ai/turnstile.js';

const SLOTS = [
  { id: 'exterior', label: 'Front / exterior', hint: 'Whole car or the panel you are worried about' },
  { id: 'interior', label: 'Interior', hint: 'Seats, dashboard, odometer' },
  { id: 'engine', label: 'Engine bay', hint: 'Cold engine bay, no close-up of documents' }
];

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    image.src = url;
  });
}

async function prepareImage(file) {
  const image = await loadImage(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, width, height);

  let brightness = null;
  try {
    const sample = document.createElement('canvas');
    sample.width = 32;
    sample.height = 32;
    const sampleCtx = sample.getContext('2d');
    sampleCtx.drawImage(image, 0, 0, 32, 32);
    const data = sampleCtx.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
    brightness = sum / (data.length / 4);
  } catch (error) {
    brightness = null;
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.76);
  return {
    dataUrl,
    base64: dataUrl.split(',')[1],
    mimeType: 'image/jpeg',
    width,
    height,
    brightness,
    originalWidth: image.width,
    originalHeight: image.height,
    name: file.name
  };
}

export function VisionPage() {
  const app = useApp();
  const gate = useTurnstileGate('vision');
  const [consent, setConsent] = React.useState(false);
  const [images, setImages] = React.useState({});
  const [context, setContext] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [offline, setOffline] = React.useState(!aiConfigured());
  const [prepareError, setPrepareError] = React.useState('');

  const list = Object.keys(images).map((key) => images[key]);

  async function choose(slot, file) {
    if (!file) return;
    setPrepareError('');
    if (!/^image\//.test(file.type)) {
      setPrepareError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    try {
      const prepared = await prepareImage(file);
      setImages(Object.assign({}, images, { [slot]: prepared }));
    } catch (error) {
      setPrepareError('That image could not be read. Try a different file.');
    }
  }

  function clear(slot) {
    const next = Object.assign({}, images);
    delete next[slot];
    setImages(next);
  }

  async function analyze() {
    setNotice('');
    setResult(null);
    if (!consent) {
      setNotice('Consent is required before any photo leaves your browser.');
      return;
    }
    if (!list.length) {
      setNotice('Add at least one photo.');
      return;
    }
    if (!aiConfigured()) {
      setOffline(true);
      setNotice('QUA Vision is not connected. Your photos have not left this browser. Use the local quality notes and the inspection checklist below.');
      return;
    }
    const blocked = gate.problem();
    if (blocked) {
      setNotice(blocked + ' No photos have left this browser.');
      return;
    }
    setLoading(true);
    try {
      const response = await askVision({
        images: list.map((image) => ({ mimeType: image.mimeType, data: image.base64 })),
        context,
        consent: true,
        turnstileToken: gate.token
      });
      setResult(response.data || null);
      setOffline(false);
    } catch (error) {
      setOffline(true);
      setNotice(isRateLimited(error)
        ? 'Daily vision allowance reached. No photos were stored. Use the checklist for a manual inspection.'
        : isAiDisabled(error)
          ? 'The AI gateway is switched off. No photos left this browser. Use the checklist for a manual inspection.'
          : isTurnstileProblem(error)
            ? 'The human check did not pass. Reload the page and try again. No photos left this browser.'
            : 'Vision is unavailable. No photos were stored. Use the local quality notes and checklist.');
    } finally {
      gate.reset();
      setLoading(false);
    }
  }

  function qualityNotes() {
    const notes = [];
    list.forEach((image) => {
      if (image.originalWidth < 900 || image.originalHeight < 650) {
        notes.push(image.name + ': low resolution (' + image.originalWidth + '×' + image.originalHeight + '). Use a larger original for a clearer view.');
      }
      if (image.brightness !== null && image.brightness < 45) {
        notes.push(image.name + ': the image looks dark. Shoot in daylight or turn on a light.');
      }
    });
    if (!notes.length && list.length) notes.push('Resolution and brightness look usable. That does not guarantee the photo shows the relevant defect.');
    return notes;
  }

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'QUA Vision'),
          h('h1', null, 'See what a photo can show.'),
          h('p', null, 'Visible scratches, dents, rust and paint inconsistencies — with the limits of a photo stated plainly. QUA Vision never certifies a car or detects hidden mechanical faults.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Badge, { tone: offline ? 'warn' : 'gold' }, offline ? 'Not connected' : 'Consent required'),
          h(Badge, null, 'No photo storage')
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h('div', { className: 'vision-layout' },
          h(Panel, null,
            h('div', { className: 'vision-form' },
              h('div', null,
                h('span', { className: 'kicker' }, 'Photo review'),
                h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, 'Upload up to three views.')
              ),
              h('div', { className: 'consent' },
                h(Checkbox, { checked: consent, onChange: setConsent },
                  'I understand that if AI is connected, these photos are sent to the QUA Worker and Google’s Gemini free tier, may be used by Google to improve its products, and are not stored by QUA. I will blur number plates, faces and documents.'
                )
              ),
              h('div', { className: 'dropzone' }, SLOTS.map((slot) => {
                const image = images[slot.id];
                return h('div', { key: slot.id, className: 'photo-slot' },
                  image ? h('img', { src: image.dataUrl, alt: slot.label + ' preview' }) : null,
                  image ? h('button', {
                    type: 'button', className: 'photo-slot__clear', 'aria-label': 'Remove ' + slot.label,
                    onClick: () => clear(slot.id)
                  }, h(Icon, { name: 'close', size: 13 })) : null,
                  h('div', { className: 'photo-slot__label' },
                    h(Icon, { name: image ? 'check' : 'camera', size: 20 }),
                    h('b', null, slot.label),
                    h('span', null, image ? 'Ready · ' + image.width + '×' + image.height : slot.hint)
                  ),
                  h('input', {
                    type: 'file', accept: 'image/*', 'aria-label': 'Upload ' + slot.label,
                    onChange: (event) => choose(slot.id, event.target.files && event.target.files[0])
                  })
                );
              })),
              prepareError ? h('p', { className: 'field__error', role: 'alert' }, prepareError) : null,
              h(Field, { id: 'v-context', label: 'Context (optional)' },
                h(Textarea, {
                  id: 'v-context', value: context, rows: 3, maxLength: 500,
                  placeholder: 'e.g. “2019 City, 48,000 km. Concerned about the front-left panel and boot floor.”',
                  onChange: setContext
                })
              ),
              gate.widget,
              h('div', { className: 'row' },
                h(Button, { onClick: analyze, disabled: loading, icon: 'eye' }, loading ? 'Reviewing…' : 'Review visible condition'),
                h(Button, { variant: 'ghost', onClick: () => { setImages({}); setResult(null); setNotice(''); } }, 'Clear photos')
              ),
              h('p', { className: 'faint small' }, 'Your browser re-encodes each image to JPEG and removes metadata before any upload. Photos are held in memory only and are never saved to localStorage.')
            )
          ),

          h('div', { className: 'stack' },
            notice ? h(Notice, { tone: 'warn' }, notice) : null,

            list.length ? h(Panel, null,
              h('span', { className: 'field__label' }, 'Local quality check'),
              h('ul', { className: 'question-list', style: { marginTop: '8px' } }, qualityNotes().map((note) => h('li', { key: note }, note)))
            ) : null,

            result ? h('div', { className: 'stack' },
              h('div', { className: 'row row--between' },
                h('div', null,
                  h('span', { className: 'kicker' }, 'Visible observations'),
                  h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, 'What the photos show')
                ),
                h(Badge, { tone: 'ai' }, 'AI observations')
              ),
              result.summary ? h(Panel, null, h('p', { style: { margin: 0 } }, result.summary)) : null,
              Array.isArray(result.observations) && result.observations.length ? h('div', { className: 'observation-list' }, result.observations.map((observation, index) => h('div', { key: index, className: 'observation' },
                h('div', { className: 'observation__head' },
                  h('b', null, observation.area || 'Observation'),
                  h(Badge, { tone: observation.confidence === 'high' ? 'ok' : observation.confidence === 'medium' ? 'warn' : 'bad' }, observation.confidence || 'low')
                ),
                h('p', null, observation.finding || ''),
                observation.basis ? h('p', { style: { color: 'var(--gold-2)' } }, 'Basis: ' + observation.basis) : null
              ))) : h(Notice, null, 'No visible issues were reported. That does not mean the car is clean — a photo cannot show hidden damage.'),
              Array.isArray(result.cannotAssess) && result.cannotAssess.length ? h('Panel', null,
                h('span', { className: 'field__label' }, 'Cannot be assessed from photos'),
                h('ul', { className: 'question-list', style: { marginTop: '8px' } }, result.cannotAssess.map((item) => h('li', { key: item }, item)))
              ) : null,
              Array.isArray(result.questions) && result.questions.length ? h('Panel', null,
                h('span', { className: 'field__label' }, 'Questions for the seller'),
                h('ul', { className: 'question-list', style: { marginTop: '8px' } }, result.questions.map((item) => h('li', { key: item }, item)))
              ) : null,
              h(Notice, { tone: 'bad' },
                h('b', null, 'This is not an inspection. '), (result.limitations || []).join(' ') || 'Photos cannot reveal structural damage, mechanical faults, odometer fraud or accident history. Pay a qualified mechanic before buying.'
              )
            ) : h(Panel, { className: 'center', style: { padding: '56px 24px' } },
              h('div', { className: 'card__icon', style: { margin: '0 auto 16px' } }, h(Icon, { name: 'eye', size: 22 })),
              h('h3', null, 'A second pair of eyes — with limits.'),
              h('p', { className: 'muted', style: { maxWidth: '46ch', margin: '8px auto 0' } }, 'Photos can show visible paint, panel and rust concerns. They cannot prove a car is accident-free, mechanically sound or genuine mileage.'),
              h('div', { className: 'row', style: { justifyContent: 'center', marginTop: '16px' } },
                h(Badge, null, 'Consent first'),
                h(Badge, null, 'No hidden-fault claims'),
                h(Badge, null, 'No certification')
              )
            ),

            h(Panel, null,
              h('span', { className: 'field__label' }, 'Prefer a manual inspection?'),
              h('p', { className: 'muted small', style: { marginTop: '6px' } }, 'The 41-point checklist covers documents, exterior, interior, engine, test drive and paperwork. It works without AI and stays in this browser.'),
              h(Button, { href: '#checklist', variant: 'ghost', icon: 'check' }, 'Open the checklist')
            )
          )
        )
      )
    )
  );
}
