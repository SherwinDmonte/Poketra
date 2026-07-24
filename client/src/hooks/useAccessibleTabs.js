import { useId, useRef } from 'react';

const normalizeIdPart = (value) =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-');

export default function useAccessibleTabs({
  tabs,
  activeTab,
  onChange,
  idPrefix = 'tabs',
}) {
  const generatedId = useId().replace(/:/g, '');
  const tabRefs = useRef([]);
  const groupId = `${normalizeIdPart(idPrefix)}-${generatedId}`;

  const tabId = (tab) => `${groupId}-tab-${normalizeIdPart(tab)}`;
  const panelId = (tab) => `${groupId}-panel-${normalizeIdPart(tab)}`;

  const selectTabAt = (index) => {
    const nextIndex = (index + tabs.length) % tabs.length;
    const nextTab = tabs[nextIndex];
    tabRefs.current[nextIndex]?.focus();
    onChange(nextTab);
  };

  const handleKeyDown = (event, index) => {
    let nextIndex;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = index + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = index - 1;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectTabAt(nextIndex);
  };

  const getTabProps = (tab, index) => ({
    id: tabId(tab),
    role: 'tab',
    'aria-selected': activeTab === tab,
    'aria-controls': panelId(tab),
    tabIndex: activeTab === tab ? 0 : -1,
    ref: (node) => {
      tabRefs.current[index] = node;
    },
    onClick: () => onChange(tab),
    onKeyDown: (event) => handleKeyDown(event, index),
  });

  const getPanelProps = (tab) => ({
    id: panelId(tab),
    role: 'tabpanel',
    'aria-labelledby': tabId(tab),
    tabIndex: 0,
  });

  return { getPanelProps, getTabProps };
}
