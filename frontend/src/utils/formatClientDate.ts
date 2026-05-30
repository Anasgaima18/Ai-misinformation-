import { useEffect, useState } from 'react';

export function useClientDate(value: string | number | Date, options?: Intl.DateTimeFormatOptions) {
  const [formatted, setFormatted] = useState('');

  useEffect(() => {
    setFormatted(new Intl.DateTimeFormat(undefined, options).format(new Date(value)));
  }, [options, value]);

  return formatted;
}
