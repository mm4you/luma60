using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;

[assembly: AssemblyTitle("Luma60")]
[assembly: AssemblyProduct("Luma60")]
[assembly: AssemblyDescription("MAD60 HE RGB lighting configurator")]
[assembly: AssemblyVersion("0.1.0.0")]
[assembly: AssemblyFileVersion("0.1.0.0")]
[assembly: AssemblyInformationalVersion("0.1.0")]

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        try
        {
            string browser = FindBrowser();
            if (browser == null)
                throw new InvalidOperationException("Cần cài Microsoft Edge hoặc Google Chrome để dùng giao diện và kết nối USB.");

            byte[] content;
            using (var page = Assembly.GetExecutingAssembly().GetManifestResourceStream("Luma60.html"))
            using (var buffer = new MemoryStream())
            {
                if (page == null) throw new InvalidOperationException("Thiếu giao diện được nhúng trong ứng dụng.");
                page.CopyTo(buffer);
                content = buffer.ToArray();
            }

            string digest;
            using (var hash = SHA256.Create())
                digest = BitConverter.ToString(hash.ComputeHash(content)).Replace("-", "").ToLowerInvariant();

            string folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Luma60", digest);
            Directory.CreateDirectory(folder);
            string file = Path.Combine(folder, "Luma60.html");
            if (!File.Exists(file) || !File.ReadAllBytes(file).SequenceEqual(content))
            {
                string temporary = Path.Combine(folder, Guid.NewGuid().ToString("N") + ".tmp");
                try
                {
                    File.WriteAllBytes(temporary, content);
                    if (File.Exists(file)) File.Replace(temporary, file, null);
                    else File.Move(temporary, file);
                }
                catch (IOException)
                {
                    if (!File.Exists(file) || !File.ReadAllBytes(file).SequenceEqual(content)) throw;
                }
                finally
                {
                    if (File.Exists(temporary)) File.Delete(temporary);
                }
            }

            using (Process.Start(new ProcessStartInfo
            {
                FileName = browser,
                Arguments = "--app=\"" + new Uri(file).AbsoluteUri + "\"",
                UseShellExecute = false
            })) { }
        }
        catch (Exception exception)
        {
            MessageBox.Show(exception.Message, "Luma60", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private static string FindBrowser()
    {
        string[] roots = {
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
        };
        string[] paths = { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" };
        return roots.Where(root => !String.IsNullOrWhiteSpace(root))
            .SelectMany(root => paths.Select(path => Path.Combine(root, path)))
            .FirstOrDefault(File.Exists);
    }
}
