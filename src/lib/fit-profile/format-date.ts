const formatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "Europe/Belgrade",
});

export const formatDate = (date: string) => formatter.format(new Date(date));
