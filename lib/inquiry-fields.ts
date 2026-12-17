import { z } from 'zod';
import type { Draft } from './profile';
export type InquiryField = NonNullable<Draft['inquiryFields']>[number];
export type InquiryAnswer = { id: string; label: string; value: string | string[] };

export function inquiryFields(draft: Draft): InquiryField[] {
  return draft.inquiryFields ?? [
    { id: 'name', label: 'Name', type: 'text', required: !draft.enquiryOptionalName },
    { id: 'email', label: 'Email', type: 'email', required: !draft.enquiryOptionalEmail },
    { id: 'phone', label: 'Phone number', type: 'tel', required: !!draft.enquiryRequirePhone },
    ...(draft.enquiryAskService ? [{ id: 'service', label: 'Service needed',
      type: draft.enquiryOptions?.length ? 'dropdown' : 'text', required: false, options: draft.enquiryOptions } as InquiryField] : []),
    ...(draft.enquiryAskBudget ? [{ id: 'budget', label: 'Project budget', type: 'text', required: false } as InquiryField] : []),
    { id: 'message', label: 'Message', type: 'textarea', required: true },
  ];
}

export function readInquiry(fields: InquiryField[], form: FormData) {
  const answers: InquiryAnswer[] = [];
  for (const field of fields) {
    const raw = form.getAll('field_' + field.id);
    if (raw.some(v => typeof v !== 'string')) return { error: 'Check ' + field.label + '.' };
    const values = (raw as string[]).map(v => v.trim()).filter(Boolean);
    if (field.required && !values.length) return { error: field.label + ' is required.' };
    if (field.type !== 'checkboxes' && values.length > 1) return { error: 'Choose one value for ' + field.label + '.' };
    if (values.some(v => v.length > (field.id === 'name' ? 100 : field.id === 'budget' ? 80 : field.id === 'service' ? 120 : field.type === 'email' ? 254 : field.type === 'tel' ? 30 : 2000)))
      return { error: field.label + ' is too long.' };
    if (['dropdown', 'checkboxes'].includes(field.type) && values.some(v => !field.options?.includes(v)))
      return { error: 'Choose a listed option for ' + field.label + '.' };
    if (field.type === 'email' && values.some(v => !z.email().safeParse(v).success))
      return { error: 'Enter a valid email for ' + field.label + '.' };
    if (field.type === 'tel' && values.some(v => !/^\+?[0-9 ()-]+$/.test(v) || !/^[0-9]{7,15}$/.test(v.replace(/\D/g, ''))))
      return { error: 'Enter 7–15 phone digits for ' + field.label + '.' };
    if (new Set(values).size !== values.length) return { error: 'Duplicate choices for ' + field.label + '.' };
    answers.push({ id: field.id, label: field.label, value: field.type === 'checkboxes' ? values : values[0] ?? '' });
  }
  return { answers };
}
