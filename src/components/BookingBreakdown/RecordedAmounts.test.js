import React from 'react';
import { shallow } from 'enzyme';
import '../../util/test-helpers';
import { fakeIntl, createTransaction } from '../../util/test-data';
import { types } from '../../util/sdkLoader';
import Total from './LineItemTotalPrice';
import Fee from './LineItemProviderCommissionMaybe';

const money = amount => new types.Money(amount, 'GBP');
const transaction = createTransaction({
  id: 'promotion',
  total: money(8500),
  commission: money(1100),
});
const [units, commission] = transaction.attributes.lineItems;
transaction.attributes.lineItems = [
  { ...units, code: 'line-item/units', lineTotal: money(10000), unitPrice: money(10000) },
  { ...units, code: 'line-item/discount', lineTotal: money(-1500), unitPrice: money(-1500) },
  commission,
];
const props = { transaction, intl: fakeIntl, promocode: true };
it('uses the recorded promotional payout and fee for the host', () => {
  expect(shallow(<Total {...props} isProvider />).text()).toContain('74');
  expect(shallow(<Fee {...props} isProvider />).text()).toContain('-11');
});
it('shows the recorded renter total without the host commission', () => {
  expect(shallow(<Total {...props} isProvider={false} />).text()).toContain('85');
  expect(shallow(<Fee {...props} isProvider={false} />).isEmptyRender()).toBe(true);
});
