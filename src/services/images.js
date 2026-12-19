export async function uploadImage(file, folder = 'products'){
 const cloud=import.meta.env.VITE_CLOUDINARY_CLOUD_NAME; const preset=import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
 if(!cloud||!preset) throw new Error('Cloudinary haijawekwa. Weka VITE_CLOUDINARY_CLOUD_NAME na VITE_CLOUDINARY_UPLOAD_PRESET kwenye .env.');
 if(!['products','customers'].includes(folder)) throw new Error('Picha inaweza kupakiwa tu kwenye sehemu iliyoruhusiwa.');
 if(!file.type.startsWith('image/')) throw new Error('Tafadhali chagua faili la picha.');
 if(file.size>8*1024*1024) throw new Error('Picha isizidi 8MB.');
 const body=new FormData();body.append('file',file);body.append('upload_preset',preset);body.append('folder',`ali-mchele/${folder}`);
 const res=await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`,{method:'POST',body});const data=await res.json();if(!res.ok)throw new Error(data.error?.message||'Imeshindikana kupakia picha.');if(typeof data.secure_url!=='string')throw new Error('Cloudinary returned no secure image URL.');return data.secure_url.replace('/upload/','/upload/f_auto,q_auto/');
}
