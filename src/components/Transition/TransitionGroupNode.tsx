import {
  action,
  atom,
  computed,
  effect,
  peek,
  sleep,
  wrap,
} from '@reatom/core';
import React, { memo } from 'react';

import { factoryComponent } from '##/utils/state';

export type TransitionGroupNodeProps = {
  children: React.ReactNode;
  animateOnMount?: boolean;
};

type ItemStatus = 'entering' | 'entered' | 'exiting';

type Item = {
  status: ItemStatus;
  node: React.ReactNode;
};

type ItemsMap = Record<string, Item>;

/**
 * Props дочернего элемента, которые группа подменяет при клонировании.
 * Тип нужен явно: в @types/react 19 `ReactElement` параметризован как
 * `P = unknown`, без дженерика `isValidElement` даёт `props: unknown`.
 */
type TransitionChildProps = {
  index?: React.Key;
  in?: boolean;
  animateOnMount?: boolean;
  onEntered?: () => void;
  onExited?: () => void;
};

type TransitionGroupNodeItemProps = {
  node: React.ReactNode;
  in: boolean;
  handleEntered: (key: React.Key) => void;
  handleExited: (key: React.Key) => void;
  id: string;
  animateOnMount: boolean;
};

const TransitionGroupNodeItem = memo(
  ({
    node,
    in: inProp,
    handleEntered,
    handleExited,
    id,
    animateOnMount,
  }: TransitionGroupNodeItemProps) => {
    if (!React.isValidElement<TransitionChildProps>(node)) {
      return node;
    }

    return React.cloneElement(node, {
      ...node.props,
      in: inProp,
      onEntered: () => {
        handleEntered(id);
        node.props.onEntered?.();
      },
      onExited: () => {
        node.props.onExited?.();
        handleExited(id);
      },
      animateOnMount,
    });
  },
);

const TransitionGroupNodeInner = factoryComponent<
  HTMLElement,
  TransitionGroupNodeProps
>(({ animateOnMount }, propsAtom) => {
  const items = atom<ItemsMap>({});

  // отслеживает изменение содержимого children (новую ссылку),
  // чтобы обновлять node у существующих ключей без повторной анимации
  const propsChildren = computed(() => propsAtom().children);
  const animateOnMountAtom = atom(!!animateOnMount);

  const processItems = action(() => {
    const props = peek(propsAtom);
    const currentItems = peek(items);
    const currentKeys = new Set(Object.keys(currentItems));
    const newKeys = new Set<string>();

    const nodes = React.Children.toArray(props.children);

    // Собираем новые ключи
    nodes.forEach((node, index) => {
      const key = String(
        React.isValidElement<TransitionChildProps>(node) ? node.key : index,
      );
      newKeys.add(key);
    });

    const nextItems: ItemsMap = {};

    // Обрабатываем текущие элементы
    for (const [key, entry] of Object.entries(currentItems)) {
      if (newKeys.has(key)) {
        // Элемент всё ещё есть — оставляем как есть
        nextItems[key] = entry;
      } else if (entry.status !== 'exiting') {
        // Элемент удалён — начинаем exit
        nextItems[key] = {
          ...entry,
          status: 'exiting',
        };
      }
      // Если уже exiting — оставляем, он удалится после анимации
    }

    // Добавляем новые элементы
    nodes.forEach((node, index) => {
      const key = String(
        React.isValidElement<TransitionChildProps>(node)
          ? (node.key ?? node.props.index ?? index)
          : index,
      );
      if (!currentKeys.has(key)) {
        nextItems[key] = {
          status: 'entering',
          node,
        };
      } else {
        // Обновляем node для существующих
        nextItems[key] = {
          ...nextItems[key],
          node,
        };
      }
    });

    items.set(nextItems);
  });

  // Обработчик завершения enter
  const handleEntered = action((key: React.Key) => {
    const currentItems = peek(items);
    const stringKey = String(key);
    const nextItems = {
      ...currentItems,
      [stringKey]: {
        ...currentItems[stringKey],
        status: 'entered' as const,
      },
    };
    items.set(nextItems);
  });

  // Обработчик завершения exit
  const handleExited = action((key: React.Key) => {
    const currentItems = peek(items);
    const nextItems = { ...currentItems };
    delete nextItems[String(key)];
    items.set(nextItems);
  });

  // Следим за изменением items
  effect(() => {
    propsChildren();
    processItems();
  });

  effect(async () => {
    await wrap(sleep(2));
    animateOnMountAtom.set(true);
  });

  return () =>
    Object.entries(items()).map(([key, entry]) => {
      return (
        <TransitionGroupNodeItem
          key={key}
          id={key}
          node={entry.node}
          in={entry.status !== 'exiting'}
          handleEntered={handleEntered}
          handleExited={handleExited}
          animateOnMount={animateOnMountAtom()}
        />
      );
    });
});

export const TransitionGroupNode = TransitionGroupNodeInner as (
  props: TransitionGroupNodeProps,
) => React.ReactElement;
