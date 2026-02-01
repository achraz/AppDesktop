
    const CODE_SECRET = "1234"; // Vous pouvez le modifier

    function verifierCode() {
      const code = document.getElementById("email").value;
      const messageDiv = document.getElementById("submitSuccessMessage");
      

      if (code === CODE_SECRET) {
        messageDiv.textContent = "Form submission successful!";
        //window.location.href='';
        //messageDiv.className = "d-none";
        // Ici, vous pouvez rediriger vers l'application réelle :
        window.location.href = "../Interface 2 client-propriétaire/test.html";
      } else {
        messageDiv.textContent = "Error. Please try again.";
        //messageDiv.className = "d-none";
      }
    }
