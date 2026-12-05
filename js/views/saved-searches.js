import { h, Button, Empty, Icon } from '../ui/components.js';
import { criteriaSummary } from '../core/finder.js';
import { dateLabel } from '../core/format.js';

export function SavedSearches(props) {
  const saved = props.saved || [];
  if (!saved.length) {
    return h(Empty, {
      icon: 'search',
      title: 'No saved searches yet',
      text: 'Prepare a search, then save it. Saved searches stay in this browser and never leave it.',
      action: props.action || null
    });
  }

  return h('div', { className: 'saved-list' }, saved.map((item) => h('div', { key: item.id, className: 'saved-item' },
    h('div', null,
      h('b', null, item.name),
      h('div', { className: 'muted' }, criteriaSummary(item.criteria)),
      item.createdAt ? h('div', { className: 'faint small' }, 'Saved ' + dateLabel(item.createdAt)) : null
    ),
    h('div', { className: 'saved-item__actions' },
      h(Button, { size: 'sm', variant: 'ghost', onClick: () => props.onRun(item) }, 'Run search'),
      h(Button, {
        size: 'sm', variant: 'danger', icon: 'trash',
        onClick: () => {
          props.onDelete(item.id);
          props.notify('Saved search removed');
        }
      }, 'Delete')
    )
  )));
}
