import './MixScrollBarExampleCssVar.css';

import { Example } from '@consta/stand';
import React from 'react';

import { cnMixScrollBar } from '##/mixs/MixScrollBar';
import { cn } from '##/utils/bem';

const cnMixScrollBarExampleCssVar = cn('MixScrollBarExampleCssVar');

export const MixScrollBarExampleCssVar = () => {
  return (
    <Example>
      <div className={cnMixScrollBarExampleCssVar()}>
        <div
          className={cnMixScrollBarExampleCssVar('ScrollContainer', [
            cnMixScrollBar(),
          ])}
        >
          <div className={cnMixScrollBarExampleCssVar('InnerContent')} />
        </div>
      </div>
    </Example>
  );
};
