import React from 'react';
import { shallow } from 'enzyme';
import '../../util/test-helpers';
import { FormattedMessage } from '../../util/reactIntl';
import { createCurrentUser } from '../../util/test-data';
import { EmailVerificationFormComponent } from './EmailVerificationForm';

describe('reopened email verification links', () => {
  it.each([
    [true, null, 'EmailVerificationForm.successTitle'],
    [false, null, 'EmailVerificationForm.verifyEmailAddress'],
    [true, 'new@example.com', 'EmailVerificationForm.verifyEmailAddress'],
  ])('handles verified=%s and pending=%s after a token error', (emailVerified, pendingEmail, title) => {
    const props = {
      currentUser: createCurrentUser('booker', { emailVerified, pendingEmail }),
      verificationError: { type: 'error', name: 'Error', message: 'Token already used or expired' },
      handleSubmit: () => {},
    };
    const form = shallow(<EmailVerificationFormComponent {...props} />);
    const content = shallow(form.prop('render')(props));
    expect(content.find(FormattedMessage).map(message => message.prop('id'))).toContain(title);
    expect(content.find(FormattedMessage).someWhere(message =>
      message.prop('id') === 'EmailVerificationForm.verificationFailed'
    )).toBe(!emailVerified || !!pendingEmail);
  });
});
