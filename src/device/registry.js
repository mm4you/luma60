const DEVICE_DRIVERS = [{model:MAD60, open:openMad60}];

function matchesDriver(device, driver) {
  const {vendorId,productId,usagePage,usage} = driver.model.filter;
  return device.vendorId === vendorId && device.productId === productId &&
    device.collections.some(collection => collection.usagePage === usagePage && collection.usage === usage);
}
