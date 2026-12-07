export const compareVersions = (a,b) => {
  const [majorA,minorA] = a.split('.').map(Number);
  const [majorB,minorB] = b.split('.').map(Number);
  return majorA - majorB || minorA - minorB;
};
