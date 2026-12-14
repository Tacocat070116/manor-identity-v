export function mountArcade(root){
 const {dataset}=root.ownerDocument.documentElement;
 dataset.arcade='on';
 root.innerHTML='<a class="px-button px-menu-start" href="./arcade/thornhouse/">심연화원 입장</a>';
 return ()=>{delete dataset.arcade};
}
