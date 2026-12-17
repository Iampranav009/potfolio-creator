import { submitInquiry } from './submitInquiry';
import { InquiryForm } from './InquiryForm';
import type { Draft } from '@/lib/profile';

export function Inquiry({ profile, handle, standalone, demo }: {
  profile: Draft; handle: string; standalone?: boolean; demo?: boolean;
}) {
  return <InquiryForm action={demo ? undefined : submitInquiry.bind(null, handle)}>
    {!standalone && <h2>Send an enquiry</h2>}
    <label>Name{!profile.enquiryOptionalName && ' *'}<input name="name" autoComplete="name" maxLength={100} required={!profile.enquiryOptionalName} /></label>
    <label>Email{!profile.enquiryOptionalEmail && ' *'}<input name="email" type="email" autoComplete="email" maxLength={254} required={!profile.enquiryOptionalEmail} /></label>
    <label>Phone number{profile.enquiryRequirePhone && ' *'}<input name="phone" type="tel" autoComplete="tel" maxLength={30} required={profile.enquiryRequirePhone} /></label>
    {profile.enquiryAskService && <label>Service needed{profile.enquiryOptions?.length ?
      <select name="service"><option value="">Choose a service</option>{profile.enquiryOptions.map(option => <option key={option}>{option}</option>)}</select>
      : <input name="service" maxLength={120} />}</label>}
    {profile.enquiryAskBudget && <label>Project budget<input name="budget" maxLength={80} /></label>}
    <label>Message *<textarea name="message" placeholder="At least 10 characters" minLength={10} maxLength={2000} rows={3} required /></label>
    <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <small>* Required. Your details will be shared with {profile.name}.</small>
  </InquiryForm>;
}
