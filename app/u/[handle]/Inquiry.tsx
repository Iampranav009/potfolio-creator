import { submitInquiry } from './submitInquiry';
import { InquiryForm } from './InquiryForm';
import { inquiryFields } from '@/lib/inquiry-fields';
import type { Draft } from '@/lib/profile';

export function Inquiry({ profile, handle, standalone, demo }: {
  profile: Draft; handle: string; standalone?: boolean; demo?: boolean;
}) {
  return <InquiryForm action={demo ? undefined : submitInquiry.bind(null, handle)} submitLabel={profile.inquirySubmitLabel} confirmationMessage={profile.inquiryConfirmationMessage}>
    {!standalone && <h2>{profile.inquiryTitle || 'Send an enquiry'}</h2>}
    {inquiryFields(profile).map(field => <div key={field.id}>
      {field.type === 'checkboxes' ? <fieldset className="inquiry-choices">
        <legend>{field.label}{field.required && ' *'}</legend>
        {field.required && <small>Select at least one option.</small>}
        {field.options?.map(option => <label key={option} className="inquiry-choice">
          <input type="checkbox" name={'field_' + field.id} value={option} />{option}
        </label>)}
      </fieldset> : <label>{field.label}{field.required && ' *'}
        {field.type === 'dropdown' ? <select name={'field_' + field.id} required={field.required}>
          <option value="">Choose an option</option>{field.options?.map(option => <option key={option}>{option}</option>)}
        </select> : field.type === 'textarea' ? <textarea name={'field_' + field.id} maxLength={2000} rows={3} required={field.required} /> :
          <input name={'field_' + field.id} type={field.type} required={field.required}
            autoComplete={field.id === 'name' ? 'name' : field.id === 'email' ? 'email' : field.id === 'phone' ? 'tel' : undefined}
            maxLength={field.id === 'name' ? 100 : field.type === 'email' ? 254 : field.type === 'tel' ? 30 : 2000} />}
      </label>}
    </div>)}
    <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <small>* Required. Your details will be shared with {profile.name}.</small>
  </InquiryForm>;
}
