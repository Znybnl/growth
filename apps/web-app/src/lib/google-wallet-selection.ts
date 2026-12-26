export function selectedGoogleWalletProgram(options:ReadonlyArray<{id:string}>, selected:string):string {
 return options.length===1 ? options[0].id : options.some(option=>option.id===selected) ? selected : "";
}
